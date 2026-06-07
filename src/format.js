import chalk from 'chalk';
import dayjs from 'dayjs';

const TAG_COLORS = [
  chalk.bgHex('#185FA5').white,
  chalk.bgHex('#0F6E56').white,
  chalk.bgHex('#534AB7').white,
  chalk.bgHex('#993C1D').white,
  chalk.bgHex('#993556').white,
  chalk.bgHex('#3B6D11').white,
];

const tagColorMap = new Map();
let colorIndex = 0;

function tagColor(tag) {
  if (!tagColorMap.has(tag)) {
    tagColorMap.set(tag, TAG_COLORS[colorIndex % TAG_COLORS.length]);
    colorIndex++;
  }
  return tagColorMap.get(tag);
}

export function formatTag(tag) {
  return tagColor(tag)(` ${tag} `);
}

export function formatEntry(entry, { compact = false } = {}) {
  const date = dayjs(entry.createdAt);
  const dateStr = chalk.dim(date.format('ddd MMM D, YYYY  h:mm A'));
  const id = chalk.dim(`#${entry.id.slice(0, 6)}`);
  const tags = entry.tags.length
    ? entry.tags.map(formatTag).join(' ')
    : '';

  if (compact) {
    const preview = entry.body.replace(/\n/g, ' ').slice(0, 72);
    const ellipsis = entry.body.length > 72 ? '…' : '';
    return [
      `${id}  ${dateStr}  ${tags}`,
      `  ${chalk.white(preview)}${chalk.dim(ellipsis)}`,
    ].join('\n');
  }

  const border = chalk.dim('─'.repeat(56));
  return [
    border,
    `${id}  ${dateStr}`,
    tags ? `Tags: ${tags}` : null,
    '',
    chalk.white(entry.body),
  ].filter(l => l !== null).join('\n');
}

export function formatDate(iso) {
  return dayjs(iso).format('YYYY-MM-DD');
}

export function printHeader(text) {
  console.log('');
  console.log(chalk.bold.white(text));
  console.log(chalk.dim('─'.repeat(56)));
}

export function printSuccess(msg) {
  console.log(chalk.green('✓') + ' ' + msg);
}

export function printError(msg) {
  console.error(chalk.red('✗') + ' ' + msg);
}

export function printDim(msg) {
  console.log(chalk.dim(msg));
}
