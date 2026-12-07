// Reads a chat log one line at a time, for bin/clean.js and bin/lifetime.js.
const fs = require('fs')
// A chat log can pass the 512 MB a string may hold, so it is read in pieces, one line at a time.
// A single line over LINE_MAX (a pasted image, a huge tool result) keeps only its start, which holds the fields read here.
const CHUNK = 1 << 20, LINE_MAX = 4 << 20
function* linesOf(file) {
  let fd; try { fd = fs.openSync(file, 'r') } catch { return }
  try {
    const buf = Buffer.alloc(CHUNK)
    let parts = [], size = 0, n
    while ((n = fs.readSync(fd, buf, 0, CHUNK, null)) > 0) {
      let from = 0
      for (let i = buf.indexOf(10, 0); i !== -1 && i < n; i = buf.indexOf(10, from)) {
        if (size < LINE_MAX) parts.push(Buffer.from(buf.subarray(from, Math.min(i, from + LINE_MAX - size))))
        yield Buffer.concat(parts).toString('utf8')
        parts = []; size = 0; from = i + 1
      }
      if (from < n && size < LINE_MAX) { const piece = buf.subarray(from, Math.min(n, from + LINE_MAX - size)); parts.push(Buffer.from(piece)); size += piece.length }
    }
    if (parts.length) yield Buffer.concat(parts).toString('utf8')
  } finally { fs.closeSync(fd) }
}
module.exports = { linesOf }
