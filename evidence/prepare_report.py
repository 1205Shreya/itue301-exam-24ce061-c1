"""Run with the bundled Python (reportlab). Rebuild after adding real screenshots."""
import json
import math
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, Preformatted

root = Path(__file__).resolve().parent.parent
evidence = root / 'evidence'
output = root / 'output' / 'pdf'
output.mkdir(parents=True, exist_ok=True)
styles = getSampleStyleSheet()
styles['BodyText'].spaceAfter = 9
screens = [
    ('01-parcels.png', 'MyParcels: cards, status badges and filter'),
    ('02-booking-201.png', 'Postman: booking returns 201'),
    ('03-validation-error.png', 'Postman: validation 400 or duplicate email 409'),
    ('04-build-chunk.png', 'Build output: separate AgentPanel chunk'),
    ('05-network-slow3g.png', 'DevTools Network: Slow 3G and on-demand AgentPanel'),
    ('06-cache-miss.png', 'Postman: X-Cache MISS'),
    ('07-cache-hit.png', 'Postman: X-Cache HIT'),
    ('08-notification.png', 'Console: POST response before NOTIFY done'),
    ('09-atlas-parcel.png', 'Atlas or Compass: saved Parcel document'),
]
missing = [name for name, title in screens if not (evidence / name).exists()]
postman_times = None
postman_path = evidence / 'postman-timings.json'
if postman_path.exists():
    postman_times = json.loads(postman_path.read_text(encoding='utf-8'))
    for key in ['miss', 'hit']:
        values = postman_times.get(key, [])
        if len(values) != 3 or any(type(value) not in (int, float) or not math.isfinite(value) or value < 0 for value in values):
            raise ValueError('Postman timings need exactly three real non-negative ms values for miss and hit')
story = []


def p(text, style='BodyText'):
    story.append(Paragraph(escape(text), styles[style]))


p('SwiftParcel - Set A Practical Report', 'Title')
p('ITUE301 | Roll: 24ce061 | Batch: c1 | 08 December 2026')
if missing or not postman_times:
    p('DRAFT - REQUIRED EVIDENCE IS INCOMPLETE', 'Heading2')
    p('Do not submit this draft as a completed evidence report. Atlas and live API checks passed; the user is collecting the required screenshots and Postman measurements.')
p('Implementation', 'Heading1')
p('React/Vite frontend with login, booking, parcel tracking and a lazy agent page with working status and hub controls. Express provides eight REST endpoints, JWT authorization, bcrypt hashing, Mongoose validation, a 60-second hub cache and a two-second asynchronous notification simulation.')
p('Verified without a database', 'Heading2')
p('Production build; separate AgentPanel chunk; schema constraints and exact collection names; compound index; bcrypt; missing/invalid/expired JWT rejection; role guard; input validation before database work; structured 404 responses. Raw results are in evidence/checks.txt.')
p('Live Atlas verification', 'Heading2')
p('All 38 live API checks passed: registration ignores supplied roles, duplicate email returns 409, wrong password returns 401, JWT expiry is one hour, seeded hubs exist, cache invalidates, closed/missing hubs and invalid weight are rejected, charge is computed on the server, parcel lookup populates the origin, owner cancellation works, and skipped/backward/terminal status changes are rejected.')
p('A follow-up audit passed 25 additional live checks for customer data isolation, newest-first ordering, populated hub fields, persisted indexes and timestamps, schema-error responses, weight boundaries, cancellation and cache contents. Detailed results are in evidence/task-audit.json and evidence/PDF-TASK-AUDIT.txt.')
p('Actual build measurements', 'Heading2')
table = Table([
    ['Build', 'Main JS kB', 'Gzip kB', 'Agent chunk kB'],
    ['Before lazy loading', '278.56', '87.73', 'None'],
    ['After lazy loading', '276.60', '87.59', '3.36'],
], colWidths=[180, 85, 80, 110])
table.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#16334d')), ('TEXTCOLOR', (0, 0), (-1, 0), colors.white), ('GRID', (0, 0), (-1, -1), .5, colors.lightgrey), ('BOTTOMPADDING', (0, 0), (-1, -1), 9), ('TOPPADDING', (0, 0), (-1, -1), 9)]))
story.append(table)
story.append(Spacer(1, 12))
p('The working agent tools are split into a separate 3.36 kB chunk. Lazy loading reduces the main JavaScript bundle by 1.96 kB; the agent chunk downloads when the route opens.')
story.append(PageBreak())
p('Cache timing', 'Heading1')
if not postman_times:
    p('Three Postman MISS/HIT timing pairs and averages are still required. No unmeasured values are reported. A HIT avoids the MongoDB query; actual results may vary with network latency.')
else:
    rows = [['Trial', 'Postman MISS ms', 'Postman HIT ms']]
    for i in range(3):
        rows.append([str(i + 1), str(postman_times['miss'][i]), str(postman_times['hit'][i])])
    miss_avg = sum(postman_times['miss']) / 3
    hit_avg = sum(postman_times['hit']) / 3
    rows.append(['Average', f'{miss_avg:.2f}', f'{hit_avg:.2f}'])
    actual_table = Table(rows, colWidths=[160, 145, 150])
    actual_table.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), .5, colors.lightgrey), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#dfeae7')), ('BOTTOMPADDING', (0, 0), (-1, -1), 7)]))
    story.append(actual_table)
    story.append(Spacer(1, 10))
    p(f'Postman averages: MISS {miss_avg:.2f} ms; HIT {hit_avg:.2f} ms. HIT avoids the database query; this small sample also includes network variation.')
measurements_path = evidence / 'api-measurements.json'
if measurements_path.exists():
    measurements = json.loads(measurements_path.read_text(encoding='utf-8'))
    rows = [['Trial', 'MISS ms', 'HIT ms']]
    misses = [r['ms'] for r in measurements['timing'] if r['cache'] == 'MISS']
    hits = [r['ms'] for r in measurements['timing'] if r['cache'] == 'HIT']
    for i, (miss, hit) in enumerate(zip(misses, hits), 1):
        rows.append([str(i), f'{miss:.2f}', f'{hit:.2f}'])
    rows.append(['Average', f'{sum(misses)/len(misses):.2f}', f'{sum(hits)/len(hits):.2f}'])
    p('Supplementary real Node fetch HTTP timings (not Postman):')
    timing_table = Table(rows, colWidths=[180, 135, 140])
    timing_table.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), .5, colors.lightgrey), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#dfeae7')), ('BOTTOMPADDING', (0, 0), (-1, -1), 7)]))
    story.append(timing_table)
    story.append(Spacer(1, 10))
    reduction = (1 - (sum(hits) / len(hits)) / (sum(misses) / len(misses))) * 100
    p(f'The cached average was about {reduction:.0f}% lower in this small local HTTP sample. These measurements include the response body and are supplementary to the required Postman timings.')
p('Richardson maturity', 'Heading2')
p('Level 2: resource URLs, HTTP methods and meaningful status codes. No Level 3 hypermedia links are provided.')
p('Scaling analysis', 'Heading2')
p('Three instances have separate caches, so invalidation on one leaves others stale. Use shared Redis. In-process events are lost on crashes; use a durable queue and notification workers. Stateless API instances share the database, cache, queue and JWT secret.')

story.append(PageBreak())
p('Required screenshots', 'Heading1')
for filename, title in screens:
    p(title, 'Heading2')
    file = evidence / filename
    if file.exists():
        picture = Image(str(file))
        picture._restrictSize(6.5 * inch, 4.5 * inch)
        story.append(picture)
        story.append(Spacer(1, 12))
    else:
        p('PENDING: capture the real application output and save it as evidence/' + filename)

story.append(PageBreak())
p('Recorded build output', 'Heading1')
p('The following is text reproduced from the actual build log, not a terminal screenshot.')
build = (evidence / 'build-after.txt').read_text(encoding='utf-8-sig')
for line in build.splitlines():
    if line.startswith('dist/') or 'built in' in line or line.startswith('vite '):
        p(line)
p('Submission checks', 'Heading1')
p('Public repository: https://github.com/1205Shreya/itue301-exam-24ce061-c1')
p('Repository visibility was verified as public and the name was corrected to match the required format.')
p('Submit the public repository URL and final commit SHA together with the completed PDF in the faculty Google Form. The final SHA is obtained using git rev-parse HEAD after the last commit.')
p('Secrets and passwords must not appear in evidence screenshots.')
p('Real notification evidence', 'Heading2')
p('The following lines are reproduced from evidence/api-integration.txt, not a console screenshot:')
log_path = evidence / 'api-integration.txt'
if log_path.exists():
    lines = log_path.read_text(encoding='utf-8-sig').splitlines()
    selected = []
    for line in lines:
        if '[NOTIFY] start' in line or '[POST] [/api/v1/parcels] [201]' in line or '[NOTIFY] done' in line:
            selected.append(line)
    for line in selected:
        p(line)


def footer(canvas, doc):
    canvas.setFont('Helvetica', 9)
    canvas.setFillColor(colors.HexColor('#59616b'))
    canvas.drawString(42, 28, 'SwiftParcel | 24ce061 | Set A')
    canvas.drawRightString(552, 28, str(doc.page))


SimpleDocTemplate(str(output / '24ce061_SetA_Report.pdf'), rightMargin=42, leftMargin=42, topMargin=42, bottomMargin=46).build(story, onFirstPage=footer, onLaterPages=footer)

# Postman collection contains no real passwords, tokens or database connection strings.
requests = [
    ('Register customer', 'POST', '/auth/register', {'name': 'Demo Customer', 'email': '{{email}}', 'password': '{{password}}', 'phone': '9876543210'}, False),
    ('Login customer - save token', 'POST', '/auth/login', {'email': '{{email}}', 'password': '{{password}}'}, False),
    ('Login agent - save agentToken', 'POST', '/auth/login', {'email': '{{agentEmail}}', 'password': '{{agentPassword}}'}, False),
    ('List hubs - capture MISS then HIT', 'GET', '/hubs', None, False),
    ('Toggle hub - invalidates cache', 'PATCH', '/hubs/{{hubId}}', None, 'agent'),
    ('Book parcel - expect 201 and charge 135', 'POST', '/parcels', {'originHubId': '{{hubId}}', 'destinationCity': 'Vadodara', 'weightKg': 2, 'serviceType': 'express', 'charge': 1}, 'customer'),
    ('My parcels', 'GET', '/parcels/my', None, 'customer'),
    ('Cancel own booked parcel', 'PATCH', '/parcels/{{parcelId}}/cancel', None, 'customer'),
    ('Advance one step', 'PATCH', '/parcels/{{parcelId}}/status', {'status': 'in-transit'}, 'agent'),
    ('Invalid ObjectId - expect 400', 'PATCH', '/parcels/not-an-id/cancel', None, 'customer'),
    ('Missing token - expect 401', 'GET', '/parcels/my', None, False),
    ('Customer cannot toggle hub - expect 403', 'PATCH', '/hubs/{{hubId}}', None, 'customer'),
]
items = []
for name, method, endpoint, body, role in requests:
    request = {'method': method, 'header': [{'key': 'Content-Type', 'value': 'application/json'}], 'url': '{{baseUrl}}' + endpoint}
    if role:
        request['auth'] = {'type': 'bearer', 'bearer': [{'key': 'token', 'value': '{{agentToken}}' if role == 'agent' else '{{token}}', 'type': 'string'}]}
    if body is not None:
        request['body'] = {'mode': 'raw', 'raw': json.dumps(body, indent=2), 'options': {'raw': {'language': 'json'}}}
    item = {'name': name, 'request': request}
    script = None
    if name.startswith('Login customer'):
        script = "if (pm.response.code === 200) pm.collectionVariables.set('token', pm.response.json().token);"
    elif name.startswith('Login agent'):
        script = "if (pm.response.code === 200) pm.collectionVariables.set('agentToken', pm.response.json().token);"
    elif name.startswith('List hubs'):
        script = "if (pm.response.code === 200 && !pm.collectionVariables.get('hubId')) { const hub = pm.response.json().hubs.find(h => h.isOperational); if (hub) pm.collectionVariables.set('hubId', hub._id); }"
    elif name.startswith('Book parcel'):
        script = "if (pm.response.code === 201) pm.collectionVariables.set('parcelId', pm.response.json().parcel._id);"
    if script:
        item['event'] = [{'listen': 'test', 'script': {'type': 'text/javascript', 'exec': [script]}}]
    items.append(item)
collection = {'info': {'name': 'SwiftParcel Set A', 'schema': 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'}, 'variable': [{'key': key, 'value': 'http://localhost:5000/api/v1' if key == 'baseUrl' else ''} for key in ['baseUrl', 'email', 'password', 'agentEmail', 'agentPassword', 'token', 'agentToken', 'hubId', 'parcelId']], 'item': items}
(evidence / 'SwiftParcel.postman_collection.json').write_text(json.dumps(collection, indent=2), encoding='utf-8')
print('Created report draft and importable Postman collection. Missing screenshots:', len(missing))
