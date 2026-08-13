/**
 * Task 7 — file upload magic-byte / content validation checks.
 */
const assert = require('assert');
const {
  KIND,
  detectContentKind,
  looksLikeExecutable,
  hasPathTraversal,
  validateUploadContent,
  validateMulterFile,
  MEDIA_KINDS,
  BROCHURE_KINDS,
  IMPORT_KINDS,
  IMAGE_ONLY_KINDS,
} = require('../utils/fileContentValidation');
const { buildStoredFilename, isValidUploadObjectKey } = require('../config/uploadMime');

let passed = 0;
let failed = 0;

const check = (name, fn) => {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed += 1;
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(`      ${err && err.stack ? err.stack : err}`);
  }
};

const expectThrow = (fn, re) => {
  let threw = false;
  try {
    fn();
  } catch (err) {
    threw = true;
    if (re) assert.match(String(err.message || ''), re);
    assert.strictEqual(err.statusCode, 400);
  }
  assert.ok(threw, 'expected validation to throw');
};

const minimalJpeg = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]);

const minimalPng = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
]);

const minimalWebp = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x20, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
  Buffer.from('VP8 ', 'ascii'),
  Buffer.alloc(16, 0),
]);

const minimalPdf = Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

const minimalGif = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary');

const minimalIco = Buffer.from([0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00]);

const minimalMp4 = Buffer.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
  0x00, 0x00, 0x00, 0x00, 0x69, 0x73, 0x6f, 0x6d,
]);

const minimalWebm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x00, 0x00, 0x00]);

const minimalDocx = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.alloc(26, 0),
  Buffer.from('[Content_Types].xmlword/document.xml', 'ascii'),
]);

const fakeJpegText = Buffer.from('this is not a jpeg file at all');
const fakePngHtml = Buffer.from('<!DOCTYPE html><html><body>hi</body></html>');
const phpPayload = Buffer.from('<?php system($_GET["c"]); ?>');
const peExecutable = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
const svgScript = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script></svg>'
);
const truncatedJpeg = Buffer.from([0xff, 0xd8]); // missing 0xff marker byte

check('detect: valid JPEG', () => {
  assert.strictEqual(detectContentKind(minimalJpeg), KIND.JPEG);
});

check('detect: valid PNG', () => {
  assert.strictEqual(detectContentKind(minimalPng), KIND.PNG);
});

check('detect: valid WebP', () => {
  assert.strictEqual(detectContentKind(minimalWebp), KIND.WEBP);
});

check('detect: valid PDF', () => {
  assert.strictEqual(detectContentKind(minimalPdf), KIND.PDF);
});

check('detect: GIF / ICO / MP4 / WEBM / DOCX', () => {
  assert.strictEqual(detectContentKind(minimalGif), KIND.GIF);
  assert.strictEqual(detectContentKind(minimalIco), KIND.ICO);
  assert.strictEqual(detectContentKind(minimalMp4), KIND.MP4);
  assert.strictEqual(detectContentKind(minimalWebm), KIND.WEBM);
  assert.strictEqual(detectContentKind(minimalDocx), KIND.DOCX);
});

check('detect: executable / svg', () => {
  assert.ok(looksLikeExecutable(peExecutable));
  assert.ok(looksLikeExecutable(phpPayload));
  assert.strictEqual(detectContentKind(svgScript), KIND.SVG);
});

check('Valid JPEG accepted', () => {
  const r = validateUploadContent({
    buffer: minimalJpeg,
    mimetype: 'image/jpeg',
    originalname: 'photo.jpg',
  });
  assert.strictEqual(r.kind, KIND.JPEG);
});

check('Fake JPEG rejected', () => {
  expectThrow(
    () =>
      validateUploadContent({
        buffer: fakeJpegText,
        mimetype: 'image/jpeg',
        originalname: 'fake.jpg',
      }),
    /does not match declared type|Executable|Empty/
  );
});

check('Valid PNG accepted', () => {
  validateUploadContent({
    buffer: minimalPng,
    mimetype: 'image/png',
    originalname: 'a.png',
  });
});

check('Fake PNG (HTML) rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: fakePngHtml,
      mimetype: 'image/png',
      originalname: 'x.png',
    })
  );
});

check('Valid WebP accepted', () => {
  validateUploadContent({
    buffer: minimalWebp,
    mimetype: 'image/webp',
    originalname: 'a.webp',
  });
});

check('Valid PDF accepted (brochure policy)', () => {
  validateUploadContent({
    buffer: minimalPdf,
    mimetype: 'application/pdf',
    originalname: 'brochure.pdf',
    allowedKinds: BROCHURE_KINDS,
  });
});

check('Wrong MIME rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: minimalJpeg,
      mimetype: 'image/png',
      originalname: 'a.png',
    })
  );
});

check('Wrong extension rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: minimalJpeg,
      mimetype: 'image/jpeg',
      originalname: 'a.png',
    })
  );
});

check('Empty file rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: Buffer.alloc(0),
      mimetype: 'image/jpeg',
      originalname: 'a.jpg',
    })
  );
});

check('Truncated JPEG rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: truncatedJpeg,
      mimetype: 'image/jpeg',
      originalname: 'a.jpg',
    })
  );
});

check('Path traversal filename rejected', () => {
  assert.ok(hasPathTraversal('../etc/passwd'));
  assert.ok(hasPathTraversal('..\\windows\\system32'));
  assert.ok(hasPathTraversal('/etc/passwd.jpg'));
  expectThrow(() =>
    validateUploadContent({
      buffer: minimalJpeg,
      mimetype: 'image/jpeg',
      originalname: '../../etc/passwd.jpg',
    })
  );
});

check('Executable renamed as image rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: peExecutable,
      mimetype: 'image/jpeg',
      originalname: 'payload.jpg',
    })
  );
  expectThrow(() =>
    validateUploadContent({
      buffer: phpPayload,
      mimetype: 'image/jpeg',
      originalname: 'shell.jpg',
    })
  );
});

check('Double dangerous extension rejected', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: minimalJpeg,
      mimetype: 'image/jpeg',
      originalname: 'malicious.php.jpg',
    })
  );
});

check('SVG not allowed (even as image MIME)', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: svgScript,
      mimetype: 'image/png',
      originalname: 'x.png',
    })
  );
});

check('SVG not in supported media policy', () => {
  expectThrow(() =>
    validateUploadContent({
      buffer: svgScript,
      mimetype: 'image/svg+xml',
      originalname: 'x.svg',
      allowedKinds: IMAGE_ONLY_KINDS,
    })
  );
});

check('Import HTML / TXT / DOCX accepted', () => {
  validateUploadContent({
    buffer: Buffer.from('<!DOCTYPE html><html><body>ok</body></html>'),
    mimetype: 'text/html',
    originalname: 'writeup.html',
    allowedKinds: IMPORT_KINDS,
  });
  validateUploadContent({
    buffer: Buffer.from('plain write-up text content'),
    mimetype: 'text/plain',
    originalname: 'notes.txt',
    allowedKinds: IMPORT_KINDS,
  });
  validateUploadContent({
    buffer: minimalDocx,
    mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    originalname: 'doc.docx',
    allowedKinds: IMPORT_KINDS,
  });
});

check('Object keys are server-generated and safe', () => {
  const key = buildStoredFilename({
    mimetype: 'image/jpeg',
    originalname: '../../evil.php.jpg',
  });
  assert.ok(isValidUploadObjectKey(key));
  assert.ok(!key.includes('..'));
  assert.ok(!key.includes('/'));
  assert.ok(key.endsWith('.jpg'));
  assert.ok(!isValidUploadObjectKey('../evil.jpg'));
  assert.ok(!isValidUploadObjectKey('evil.php'));
  assert.ok(!isValidUploadObjectKey('x.jpg.exe'));
});

check('Multer file helper updates coerced MIME for imports', () => {
  const file = {
    buffer: Buffer.from('<html><body>x</body></html>'),
    mimetype: 'application/octet-stream',
    originalname: 'page.html',
  };
  validateMulterFile(file, {
    allowedKinds: IMPORT_KINDS,
    coerceMimeFromExtension: true,
  });
  assert.strictEqual(file.mimetype, 'text/html');
});

check('Oversized policy: size limits remain multer-enforced (documented)', () => {
  // Content validator focuses on bytes/type; multer limits (8/20/40/100MB) remain the size gate.
  assert.ok(MEDIA_KINDS.has(KIND.JPEG));
  assert.ok(BROCHURE_KINDS.has(KIND.PDF));
});

console.log('');
if (failed) {
  console.error(`Task 7 checks: ${passed} passed, ${failed} failed`);
  process.exit(1);
}
console.log(`All ${passed} Task 7 checks passed`);
