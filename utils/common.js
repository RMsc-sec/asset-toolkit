/**
 * Common utilities for Asset Toolkit
 */

// ============ Text Parsing ============

/** Parse input text into non-empty trimmed lines */
function parseLines(text) {
  if (!text) return [];
  return text.split(/\r?\n/).map(s => s.trim()).filter(s => s.length > 0);
}

/** Parse input text, keep empty lines for accurate line counting */
function parseLinesKeepEmpty(text) {
  if (!text) return [];
  return text.split(/\r?\n/);
}

// ============ IP / Domain Regex ============

const IP_REGEX = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/;

const IP_CIDR_REGEX = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\/\d{1,2}\b/;

const URL_REGEX = /\bhttps?:\/\/[^\s<>"{}|\\^`[\]]+/gi;

const DOMAIN_REGEX = /\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}\b/g;

/** Get TLD from domain name */
function getTLD(domain) {
  const parts = domain.split('.');
  return parts.slice(-2).join('.');
}

// ============ IP C-Segment ============

/** Extract /24 C-segment from an IP */
function getCSegment(ip) {
  const parts = ip.split('.');
  if (parts.length === 4) {
    return parts.slice(0, 3).join('.') + '.0/24';
  }
  return null;
}

/** Get C-segment range (first 3 octets with .1-.254) */
function getCSegmentRange(ip) {
  const parts = ip.split('.');
  if (parts.length === 4) {
    return parts.slice(0, 3).join('.') + '.1-' + parts.slice(0, 3).join('.') + '.254';
  }
  return null;
}

// ============ Clipboard ============

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  }
}

async function pasteFromClipboard() {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return '';
  }
}

// ============ File Download ============

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadAllAsZip(files) {
  // Simple: merge all into one file with headers
  let content = '';
  for (const f of files) {
    content += `# ===== ${f.name} =====\n${f.text}\n\n`;
  }
  downloadText('asset-toolkit-all.txt', content);
}

// ============ Toast ============

let toastTimer = null;

function showToast(message, duration = 2000) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  if (toastTimer) clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

// ============ Count Update ============

function updateCharCount(inputId, countId) {
  const input = document.getElementById(inputId);
  const count = document.getElementById(countId);
  if (!input || !count) return;
  const lines = parseLinesKeepEmpty(input.value);
  const nonEmpty = lines.filter(s => s.trim().length > 0).length;
  count.textContent = `${nonEmpty} 行`;
}
