"""Run with the bundled Python (reportlab). Rebuild after adding real screenshots."""
import json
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
story = []


def p(text, style='BodyText'):
    story.append(Paragraph(escape(text), styles[style]))


p('SwiftParcel - Set A Practical Report', 'Title')
p('ITUE301 | Roll: 24ce061 | Batch: c1 | 08 December 2026')
if missing:
    p('DRAFT - REQUIRED SCREENSHOT EVIDENCE IS INCOMPLETE', 'Heading2')
    p('Do not submit this draft as a completed evidence report. The application is implemented, but Atlas verification and the screenshots listed below must be completed.')
p('Implementation', 'Heading1')
p('React/Vite frontend with login, booking, parcel tracking and a lazy agent page. Express provides eight REST endpoints, JWT authorization, bcrypt hashing, Mongoose validation, a 60-second hub cache and a two-second asynchronous notification simulation.')
p('Verified without a database', 'Heading2')
p('Production build; separate AgentPanel chunk; schema constraints and exact collection names; compound index; bcrypt; missing/invalid/expired JWT rejection; role guard; input validation before database work; structured 404 responses. Raw results are in evidence/checks.txt.')
p('Actual build measurements', 'Heading2')
table = Table([
    ['Build', 'Main JS kB', 'Gzip kB', 'Agent chunk kB'],
    ['Before lazy loading', '269.56', '85.45', 'None'],
    ['After lazy loading', '270.45', '85.85', '0.43'],
], colWidths=[180, 85, 80, 110])
table.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#16334d')), ('TEXTCOLOR', (0, 0), (-1, 0), colors.white), ('GRID', (0, 0), (-1, -1), .5, colors.lightgrey), ('BOTTOMPADDING', (0, 0), (-1, -1), 9), ('TOPPADDING', (0, 0), (-1, -1), 9)]))
story.append(table)
story.append(Spacer(1, 12))
p('The small panel is split into a separate chunk. The lazy-loading runtime increases the main bundle by 0.89 kB; splitting a tiny component does not guarantee a smaller main bundle.')
p('Cache timing', 'Heading2')
p('Three Postman MISS/HIT timing pairs and averages are still required. No unmeasured values are reported. A HIT avoids the MongoDB query; actual results may vary with network latency.')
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
p('Existing repository: https://github.com/1205Shreya/itue301-exam--24ce061---c1-')
p('The paper requires the name itue301-exam-24ce061-c1. Review repository naming and public visibility before submitting.')
p('Submit the public repository URL and final commit SHA together with the completed PDF in the faculty Google Form. The final SHA is obtained using git rev-parse HEAD after the last commit.')
p('Secrets and passwords must not appear in evidence screenshots.')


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
        script = "if (pm.response.code === 200) { const hub = pm.response.json().hubs.find(h => h.isOperational); if (hub) pm.collectionVariables.set('hubId', hub._id); }"
    elif name.startswith('Book parcel'):
        script = "if (pm.response.code === 201) pm.collectionVariables.set('parcelId', pm.response.json().parcel._id);"
    if script:
        item['event'] = [{'listen': 'test', 'script': {'type': 'text/javascript', 'exec': [script]}}]
    items.append(item)
collection = {'info': {'name': 'SwiftParcel Set A', 'schema': 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'}, 'variable': [{'key': key, 'value': 'http://localhost:5000/api/v1' if key == 'baseUrl' else ''} for key in ['baseUrl', 'email', 'password', 'agentEmail', 'agentPassword', 'token', 'agentToken', 'hubId', 'parcelId']], 'item': items}
(evidence / 'SwiftParcel.postman_collection.json').write_text(json.dumps(collection, indent=2), encoding='utf-8')
print('Created report draft and importable Postman collection. Missing screenshots:', len(missing))
