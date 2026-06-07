import dayjs from 'dayjs';

function groupByDate(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const key = dayjs(entry.createdAt).format('YYYY-MM-DD');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return groups;
}

export function toMarkdown(entries, { title = 'devlog export' } = {}) {
  if (!entries.length) return `# ${title}\n\n_No entries found._\n`;

  const groups = groupByDate(entries);
  const lines = [];

  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`_Generated ${dayjs().format('MMMM D, YYYY [at] h:mm A')} · ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}_`);
  lines.push('');

  const allTags = [...new Set(entries.flatMap(e => e.tags))].sort();
  if (allTags.length) {
    lines.push('**Tags in this export:** ' + allTags.map(t => `\`${t}\``).join(', '));
    lines.push('');
  }

  lines.push('---');
  lines.push('');

  for (const [date, dayEntries] of [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]))) {
    const heading = dayjs(date).format('dddd, MMMM D YYYY');
    lines.push(`## ${heading}`);
    lines.push('');

    for (const entry of dayEntries) {
      const time = dayjs(entry.createdAt).format('h:mm A');
      lines.push(`### ${time}`);

      if (entry.tags.length) {
        lines.push('');
        lines.push('**Tags:** ' + entry.tags.map(t => `\`${t}\``).join(' '));
      }

      lines.push('');
      lines.push(entry.body);
      lines.push('');
      lines.push(`<sub>id: ${entry.id}</sub>`);
      lines.push('');
    }
  }

  return lines.join('\n');
}
