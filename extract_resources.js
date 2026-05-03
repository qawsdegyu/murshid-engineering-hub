const fs = require('fs');
const content = fs.readFileSync('src/data/mockData.ts', 'utf8');

// Regex to find resourcesByCourse object content
const startMarker = 'export const resourcesByCourse: Record<string, Resource[]> = {';
const startIndex = content.indexOf(startMarker);
if (startIndex === -1) {
    console.error('Could not find resourcesByCourse');
    process.exit(1);
}

const resourcesText = content.slice(startIndex + startMarker.length);
// Find the closing brace of the object (this is a bit simplistic but might work if the object is at the end or followed by other exports)
let braceCount = 1;
let endIndex = -1;
for (let i = 0; i < resourcesText.length; i++) {
    if (resourcesText[i] === '{') braceCount++;
    if (resourcesText[i] === '}') braceCount--;
    if (braceCount === 0) {
        endIndex = i;
        break;
    }
}

if (endIndex === -1) {
    console.error('Could not find end of resourcesByCourse');
    process.exit(1);
}

const rawData = resourcesText.slice(0, endIndex);

// Split by course IDs
const courses = rawData.split(/^\s*([a-zA-Z0-9_]+|"[^"]+"): \[/m).filter(s => s.trim().length > 0);

const inserts = [];

for (let i = 0; i < courses.length; i += 2) {
    const courseId = courses[i].replace(/"/g, '').trim();
    const itemsText = courses[i + 1];
    
    // Parse individual items
    const itemRegex = /\{([\s\S]*?)\}/g;
    let match;
    while ((match = itemRegex.exec(itemsText)) !== null) {
        const itemStr = match[1];
        
        const id = (itemStr.match(/id:\s*["']([^"']+)["']/) || [])[1];
        const title = (itemStr.match(/title:\s*["']([^"']+)["']/) || [])[1];
        const type = (itemStr.match(/type:\s*["']([^"']+)["']/) || [])[1];
        const uploader = (itemStr.match(/uploader:\s*["']([^"']+)["']/) || [])[1] || 'Admin';
        const size = (itemStr.match(/size:\s*["']([^"']+)["']/) || [])[1] || 'N/A';
        const urlMatch = itemStr.match(/url:\s*["']([^"']+)["']/) || itemStr.match(/url:\s*(SAMPLE_PDF|SAMPLE_VIDEO|SAMPLE_DOC)/);
        let url = urlMatch ? urlMatch[1] : '';
        
        if (url === 'SAMPLE_PDF') url = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';
        if (url === 'SAMPLE_VIDEO') url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
        if (url === 'SAMPLE_DOC') url = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

        if (id && title && type && url) {
            inserts.push(`('${id}', '${courseId}', '${title.replace(/'/g, "''")}', '${type}', '${uploader.replace(/'/g, "''")}', '${size}', '${url}')`);
        }
    }
}

const sql = `INSERT INTO course_resources (id, course_id, title, type, uploader, size, url) VALUES\n` + inserts.join(',\n') + ';';
fs.writeFileSync('all_resources.sql', sql);
console.log(`Generated SQL for ${inserts.length} resources.`);
