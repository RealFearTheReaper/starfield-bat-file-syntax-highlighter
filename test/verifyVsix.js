const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function listZipEntries(zipPath) {
    const buf = fs.readFileSync(zipPath);
    const eocdSig = 0x06054b50;
    let eocdOffset = -1;
    const minOffset = Math.max(0, buf.length - 65557);
    for (let i = buf.length - 22; i >= minOffset; i--) {
        if (buf.readUInt32LE(i) === eocdSig) {
            eocdOffset = i;
            break;
        }
    }
    assert.notEqual(eocdOffset, -1, `Could not find ZIP End of Central Directory in ${zipPath}`);

    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    const cdSize = buf.readUInt32LE(eocdOffset + 12);
    const cdOffset = buf.readUInt32LE(eocdOffset + 16);
    assert.ok(cdOffset + cdSize <= buf.length, "ZIP Central Directory exceeds file bounds");

    const entries = [];
    let pos = cdOffset;
    const cdSig = 0x02014b50;
    for (let i = 0; i < totalEntries; i++) {
        assert.equal(buf.readUInt32LE(pos), cdSig, `Invalid central directory signature at ${pos}`);
        const nameLen = buf.readUInt16LE(pos + 28);
        const extraLen = buf.readUInt16LE(pos + 30);
        const commentLen = buf.readUInt16LE(pos + 32);
        const nameStart = pos + 46;
        const name = buf.subarray(nameStart, nameStart + nameLen).toString("utf8");
        entries.push(name);
        pos = nameStart + nameLen + extraLen + commentLen;
    }
    return entries;
}

function findVsixPath() {
    const arg = process.argv.find(a => a.startsWith("--vsix="));
    if (arg) {
        return path.resolve(arg.slice("--vsix=".length));
    }
    const root = path.resolve(__dirname, "..");
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    const expectedPath = path.join(root, `${pkg.name}-${pkg.version}.vsix`);
    assert.ok(fs.existsSync(expectedPath), `Expected VSIX not found: ${expectedPath}`);
    return expectedPath;
}

const vsixPath = findVsixPath();
const entries = listZipEntries(vsixPath);
const lowerEntries = new Set(entries.map(e => e.toLowerCase()));

console.log(`Verified VSIX: ${path.basename(vsixPath)} (${entries.length} entries)`);
for (const entry of entries) {
    console.log(`  - ${entry}`);
}

const requiredExact = [
    "extension/package.json",
    "extension/language-configuration.json",
    "extension/starfield-batch.tmLanguage.json",
    "extension/assets/syntax-dark.png",
    "extension/assets/syntax-light.png"
];
for (const req of requiredExact) {
    assert.ok(entries.includes(req), `Missing required VSIX entry: ${req}`);
}

assert.ok(
    lowerEntries.has("extension/license.txt") || lowerEntries.has("extension/license"),
    "Missing required VSIX entry: extension/LICENSE.txt or extension/LICENSE"
);
assert.ok(lowerEntries.has("extension/readme.md"), "Missing required VSIX entry: extension/readme.md");
assert.ok(lowerEntries.has("extension/changelog.md"), "Missing required VSIX entry: extension/changelog.md");

const forbiddenPrefixes = [
    "extension/test/",
    "extension/.github/",
    "extension/.vscode/",
    "extension/node_modules/"
];
const forbiddenExactLower = new Set([
    "extension/agents.md",
    "extension/design.md"
]);

for (const entry of entries) {
    const lower = entry.toLowerCase();
    for (const prefix of forbiddenPrefixes) {
        assert.equal(lower.startsWith(prefix), false, `Forbidden prefix in VSIX: ${entry}`);
    }
    assert.equal(forbiddenExactLower.has(lower), false, `Forbidden file in VSIX: ${entry}`);
    assert.equal(lower.endsWith(".svg"), false, `Forbidden SVG asset in VSIX: ${entry}`);
    assert.equal(lower.endsWith(".vsix"), false, `Nested VSIX in archive: ${entry}`);
}

console.log("[PASS] VSIX archive contents verified cleanly.");
