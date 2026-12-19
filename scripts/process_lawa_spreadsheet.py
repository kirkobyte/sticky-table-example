import argparse
from collections import defaultdict
from datetime import datetime, timedelta
import json
import math
from pathlib import Path
import re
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


def process_workbook(workbook_path):
    indicators = {}
    annual_values = defaultdict(dict)
    with ZipFile(workbook_path) as archive:
        strings = shared_strings(archive)
        sheets, date_1904 = sheet_targets(archive)
        sheet_name = 'Monitoring results (2004-2025)'
        if sheet_name not in sheets:
            raise ValueError(f'Missing worksheet: {sheet_name}')
        epoch = datetime(1904, 1, 1) if date_1904 else datetime(1899, 12, 30)
        headers = None
        indicator_column = None
        date_column = None
        value_column = None
        site_column = None
        with archive.open(sheets[sheet_name]) as source:
            for _, element in ET.iterparse(source, events=('end',)):
                if element.tag != f'{{{MAIN_NS}}}row':
                    continue
                values = row_values(element, strings)
                if headers is None:
                    headers = {value: column for column, value in values.items()}
                    indicator_column = headers['Indicator']
                    date_column = headers['SampleDate']
                    value_column = headers['Value']
                    site_column = headers['LawaSiteID']
                    element.clear()
                    continue
                indicator = values.get(indicator_column, '')
                if indicator:
                    if indicator not in INDICATOR_IDS:
                        raise ValueError(f'Unmapped indicator: {indicator}')
                    entry = indicators.setdefault(indicator, {
                        'id': INDICATOR_IDS[indicator],
                        'name': indicator,
                        'sampleCount': 0,
                        'invalidOrMissing': 0,
                        'minimum': None,
                        'maximum': None,
                        'firstSampleDate': None,
                        'lastSampleDate': None,
                        'sites': set(),
                    })
                    try:
                        sample_date = (epoch + timedelta(days=float(values[date_column]))).date()
                        value = float(values[value_column])
                        if not math.isfinite(value):
                            raise ValueError('Non-finite value')
                    except (KeyError, TypeError, ValueError):
                        entry['invalidOrMissing'] += 1
                        element.clear()
                        continue
                    entry['sampleCount'] += 1
                    entry['minimum'] = value if entry['minimum'] is None else min(entry['minimum'], value)
                    entry['maximum'] = value if entry['maximum'] is None else max(entry['maximum'], value)
                    entry['firstSampleDate'] = sample_date if entry['firstSampleDate'] is None else min(entry['firstSampleDate'], sample_date)
                    entry['lastSampleDate'] = sample_date if entry['lastSampleDate'] is None else max(entry['lastSampleDate'], sample_date)
                    entry['sites'].add(values.get(site_column, ''))
                    year = annual_values[indicator].setdefault(sample_date.year, {
                        'samples': 0,
                        'sum': 0.0,
                        'minimum': value,
                        'maximum': value,
                    })
                    year['samples'] += 1
                    year['sum'] += value
                    year['minimum'] = min(year['minimum'], value)
                    year['maximum'] = max(year['maximum'], value)
                element.clear()
    output_indicators = []
    for indicator, entry in indicators.items():
        annual = []
        for year, values in sorted(annual_values[indicator].items()):
            annual.append({
                'year': year,
                'average': round(values['sum'] / values['samples'], 4),
                'minimum': clean_number(values['minimum']),
                'maximum': clean_number(values['maximum']),
                'samples': values['samples'],
            })
        output_indicators.append({
            'id': entry['id'],
            'name': entry['name'],
            'sampleCount': entry['sampleCount'],
            'invalidOrMissing': entry['invalidOrMissing'],
            'siteCount': len(entry['sites']),
            'minimum': clean_number(entry['minimum']),
            'maximum': clean_number(entry['maximum']),
            'firstSampleDate': entry['firstSampleDate'].isoformat(),
            'lastSampleDate': entry['lastSampleDate'].isoformat(),
            'annual': annual,
        })
    output_indicators.sort(key=lambda item: INDICATOR_ORDER.index(item['id']))
    return {
        'source': {
            'name': 'LAWA river ecology monitoring data',
            'workbook': workbook_path.name,
            'published': '2026-10-27',
            'url': 'https://www.lawa.org.nz/explore-data/river-quality',
            'factsheet': 'https://www.lawa.org.nz/learn/factsheets/benthic-macroinvertebrates',
            'license': 'Creative Commons Attribution 4.0 International',
            'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
            'attribution': 'Data sourced from LAWA (Land, Air, Water Aotearoa) and LAWA partner agencies.',
            'modification': 'Annual unweighted aggregates calculated across all monitoring sites; no quality-code filtering applied.',
        },
        'indicators': output_indicators,
    }


def main():
    parser = argparse.ArgumentParser(description='Aggregate LAWA indicator values by year.')
    parser.add_argument('workbook', type=Path)
    parser.add_argument('--output', type=Path, default=Path('src/data/river-ecology.json'))
    args = parser.parse_args()
    result = process_workbook(args.workbook)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    for indicator in result['indicators']:
        annual = indicator['annual']
        print(
            f"{indicator['id']}: {indicator['sampleCount']} rows, "
            f"{annual[0]['year']}-{annual[-1]['year']}, "
            f"range {indicator['minimum']}-{indicator['maximum']}, "
            f"{len(annual)} annual points"
        )
    print(f'Wrote {args.output}')


if __name__ == '__main__':
    main()
