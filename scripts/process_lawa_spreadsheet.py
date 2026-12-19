import argparse
from collections import Counter, defaultdict
from datetime import datetime, timedelta
import json
import math
from pathlib import Path
import re
import unicodedata
from zipfile import ZipFile
import xml.etree.ElementTree as ET

MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
NS = {'m': MAIN_NS, 'r': REL_NS}
INDICATOR_IDS = {
    'Macroinvertebrate Community Index (MCI)': 'mci',
    'Quantitative Macroinvertebrate Community Index (QMCI)': 'qmci',
    'Average Score per Metric (ASPM)': 'aspm',
    'Percentage EPT taxa': 'ept',
    'Taxa Richness': 'taxa-richness',
}
INDICATOR_ORDER = ['mci', 'qmci', 'aspm', 'ept', 'taxa-richness']


def shared_strings(archive):
    if 'xl/sharedStrings.xml' not in archive.namelist():
        return []
    root = ET.fromstring(archive.read('xl/sharedStrings.xml'))
    return [
        ''.join(node.text or '' for node in item.findall('.//m:t', NS))
        for item in root.findall('m:si', NS)
    ]


def sheet_targets(archive):
    workbook = ET.fromstring(archive.read('xl/workbook.xml'))
    relationships = ET.fromstring(archive.read('xl/_rels/workbook.xml.rels'))
    targets = {relationship.attrib['Id']: relationship.attrib['Target'] for relationship in relationships}
    sheets = {}
    for sheet in workbook.findall('m:sheets/m:sheet', NS):
        target = targets[sheet.attrib[f'{{{REL_NS}}}id']].lstrip('/')
        if not target.startswith('xl/'):
            target = f'xl/{target}'
        sheets[sheet.attrib['name']] = target
    workbook_properties = workbook.find('m:workbookPr', NS)
    date_1904 = workbook_properties is not None and workbook_properties.attrib.get('date1904') in {'1', 'true'}
    return sheets, date_1904


def row_values(row, strings):
    values = {}
    for cell in row.findall('m:c', NS):
        reference = cell.attrib.get('r', '')
        match = re.match(r'[A-Z]+', reference)
        if not match:
            continue
        column = match.group(0)
        cell_type = cell.attrib.get('t')
        if cell_type == 'inlineStr':
            value = ''.join(node.text or '' for node in cell.findall('.//m:t', NS))
        else:
            value_node = cell.find('m:v', NS)
            value = '' if value_node is None else (value_node.text or '')
            if cell_type == 's' and value:
                value = strings[int(value)]
        values[column] = value
    return values


def clean_number(value):
    return int(value) if float(value).is_integer() else value


def optional_number(value):
    try:
        number = float(value)
        return number if math.isfinite(number) else None
    except (TypeError, ValueError):
        return None


def slugify(value):
    value = value.replace("'", '').replace('’', '')
    ascii_value = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode('ascii')
    return re.sub(r'[^a-z0-9]+', '-', ascii_value.lower()).strip('-')


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


def process_workbook(workbook_path, output_directory):
    locations = {}
    location_indicators = defaultdict(set)
    series = defaultdict(lambda: defaultdict(list))
    region_locations = defaultdict(set)
    region_samples = Counter()
    observation_keys = set()
    repeated_date_count = 0
    invalid_or_missing = 0
    with ZipFile(workbook_path) as archive:
        strings = shared_strings(archive)
        sheets, date_1904 = sheet_targets(archive)
        sheet_name = 'Monitoring results (2004-2025)'
        if sheet_name not in sheets:
            raise ValueError(f'Missing worksheet: {sheet_name}')
        epoch = datetime(1904, 1, 1) if date_1904 else datetime(1899, 12, 30)
        headers = None
        columns = {}
        with archive.open(sheets[sheet_name]) as source:
            for _, element in ET.iterparse(source, events=('end',)):
                if element.tag != f'{{{MAIN_NS}}}row':
                    continue
                values = row_values(element, strings)
                if headers is None:
                    headers = {value: column for column, value in values.items()}
                    for name in ('Region', 'Agency', 'Catchment', 'LawaSiteID', 'SiteID', 'Latitude', 'Longitude', 'REC_LandCoverType', 'Indicator', 'SampleDate', 'Value'):
                        columns[name] = headers[name]
                    element.clear()
                    continue
                indicator_name = values.get(columns['Indicator'], '')
                location_id = values.get(columns['LawaSiteID'], '')
                if indicator_name and location_id:
                    if indicator_name not in INDICATOR_IDS:
                        raise ValueError(f'Unmapped indicator: {indicator_name}')
                    try:
                        sample_date = (epoch + timedelta(days=float(values[columns['SampleDate']]))).date()
                        value = float(values[columns['Value']])
                        if not math.isfinite(value):
                            raise ValueError('Non-finite value')
                    except (KeyError, TypeError, ValueError):
                        invalid_or_missing += 1
                        element.clear()
                        continue
                    indicator_id = INDICATOR_IDS[indicator_name]
                    metadata = {
                        'id': location_id,
                        'name': values.get(columns['SiteID'], ''),
                        'region': values.get(columns['Region'], ''),
                        'agency': values.get(columns['Agency'], ''),
                        'catchment': values.get(columns['Catchment'], ''),
                        'latitude': optional_number(values.get(columns['Latitude'])),
                        'longitude': optional_number(values.get(columns['Longitude'])),
                        'landCover': values.get(columns['REC_LandCoverType'], ''),
                    }
                    if location_id in locations and any(locations[location_id][key] != value for key, value in metadata.items()):
                        raise ValueError(f'Conflicting metadata for location: {location_id}')
                    entry = locations.setdefault(location_id, {
                        **metadata,
                        'firstSampleDate': sample_date,
                        'lastSampleDate': sample_date,
                        'sampleCount': 0,
                    })
                    entry['firstSampleDate'] = min(entry['firstSampleDate'], sample_date)
                    entry['lastSampleDate'] = max(entry['lastSampleDate'], sample_date)
                    entry['sampleCount'] += 1
                    location_indicators[location_id].add(indicator_id)
                    series[location_id][indicator_id].append([sample_date.isoformat(), clean_number(value)])
                    region = metadata['region']
                    region_locations[region].add(location_id)
                    region_samples[region] += 1
                    observation_key = (location_id, indicator_id, sample_date.isoformat())
                    if observation_key in observation_keys:
                        repeated_date_count += 1
                    else:
                        observation_keys.add(observation_key)
                element.clear()
    regions = sorted(region_locations)
    region_slugs = {region: slugify(region) for region in regions}
    if len(set(region_slugs.values())) != len(region_slugs):
        raise ValueError('Region slugs are not unique')
    output_directory.mkdir(parents=True, exist_ok=True)
    for old_file in output_directory.glob('*.json'):
        old_file.unlink()
    region_summaries = []
    for region in regions:
        slug = region_slugs[region]
        location_ids = sorted(region_locations[region], key=lambda location_id: (locations[location_id]['name'], location_id))
        region_series = {}
        for location_id in location_ids:
            region_series[location_id] = {
                indicator_id: sorted(observations, key=lambda observation: observation[0])
                for indicator_id, observations in sorted(
                    series[location_id].items(),
                    key=lambda item: INDICATOR_ORDER.index(item[0]),
                )
            }
        filename = f'{slug}.json'
        payload = {
            'region': region,
            'locationCount': len(location_ids),
            'sampleCount': region_samples[region],
            'series': region_series,
        }
        write_json(output_directory / filename, payload)
        region_summaries.append({
            'name': region,
            'slug': slug,
            'file': filename,
            'locationCount': len(location_ids),
            'sampleCount': region_samples[region],
        })
    index_locations = []
    for location_id, entry in locations.items():
        slug = region_slugs[entry['region']]
        index_locations.append({
            **entry,
            'firstSampleDate': entry['firstSampleDate'].isoformat(),
            'lastSampleDate': entry['lastSampleDate'].isoformat(),
            'regionSlug': slug,
            'dataFile': f'{slug}.json',
            'indicatorIds': sorted(location_indicators[location_id], key=INDICATOR_ORDER.index),
        })
    index_locations.sort(key=lambda location: (location['region'], location['name'], location['id']))
    observation_count = sum(len(observations) for location_series in series.values() for observations in location_series.values())
    series_count = sum(len(location_series) for location_series in series.values())
    index = {
        'source': {
            'name': 'LAWA river ecology monitoring data',
            'workbook': workbook_path.name,
            'published': '2026-10-27',
            'url': 'https://www.lawa.org.nz/explore-data/river-quality',
            'factsheet': 'https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates',
            'license': 'Creative Commons Attribution 4.0 International',
            'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
            'attribution': 'Data sourced from LAWA (Land, Air, Water Aotearoa) and LAWA partner agencies.',
            'modification': 'Raw numeric observations grouped by location and indicator and sharded by region; no temporal or spatial aggregation and no quality-code filtering. Repeated location/indicator/date records are preserved.',
            'locationCount': len(locations),
            'seriesCount': series_count,
            'observationCount': observation_count,
            'repeatedDateCount': repeated_date_count,
            'invalidOrMissing': invalid_or_missing,
        },
        'regions': region_summaries,
        'locations': index_locations,
    }
    write_json(output_directory / 'index.json', index)
    return index


def main():
    parser = argparse.ArgumentParser(description='Group LAWA observations into per-location time series.')
    parser.add_argument('workbook', type=Path)
    parser.add_argument('--output', type=Path, default=Path('public/data/river-ecology'))
    args = parser.parse_args()
    result = process_workbook(args.workbook, args.output)
    source = result['source']
    print(
        f"Processed {source['observationCount']} observations at {source['locationCount']} locations "
        f"into {source['seriesCount']} location-indicator series across {len(result['regions'])} regions."
    )
    print(f"Repeated location/indicator/date records preserved: {source['repeatedDateCount']}")
    print(f"Invalid or missing records skipped: {source['invalidOrMissing']}")
    for region in result['regions']:
        path = args.output / region['file']
        print(f"{region['name']}: {region['locationCount']} locations, {region['sampleCount']} observations, {path.stat().st_size // 1024} KiB")
    print(f"Index: {(args.output / 'index.json').stat().st_size // 1024} KiB")
    print(f'Wrote {args.output}')


if __name__ == '__main__':
    main()
