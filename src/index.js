#!/usr/bin/env node

import { program } from 'commander';
import chalk from 'chalk';
import { input, editor, confirm, checkbox } from '@inquirer/prompts';
import dayjs from 'dayjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import { getAllEntries, addEntry, deleteEntry, getDataPath } from './store.js';
import { formatEntry, formatTag, printHeader, printSuccess, printError, printDim } from './format.js';
import { toMarkdown } from './export.js';

program
  .name('devlog')
  .description('A terminal journal for developers')
  .version('1.0.0');

// ─── add ──────────────────────────────────────────────────────────────────────

program
  .command('add')
  .description('Add a new log entry')
  .option('-m, --message <text>', 'Entry text (skip editor prompt)')
  .option('-t, --tags <tags>', 'Comma-separated tags (e.g. "fix,auth")')
  .action(async (opts) => {
    let body = opts.message;

    if (!body) {
      console.log(chalk.dim('Opening editor… (save and close to submit, leave empty to cancel)'));
      try {
        body = await editor({
          message: 'Entry',
          postfix: '.md',
          waitForUseInput: false,
        });
      } catch {
        printError('Cancelled.');
        process.exit(0);
      }
    }

    body = body.trim();
    if (!body) {
      printError('Entry is empty — nothing saved.');
      process.exit(1);
    }

    let tags = [];
    if (opts.tags) {
      tags = opts.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    } else {
      const raw = await input({ message: 'Tags (comma-separated, optional):' });
      tags = raw.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
    }

    const entry = {
      id: crypto.randomUUID(),
      body,
      tags,
      createdAt: new Date().toISOString(),
    };

    addEntry(entry);
    console.log('');
    printSuccess(`Entry saved  ${chalk.dim('#' + entry.id.slice(0, 6))}`);
    if (tags.length) console.log('  ' + tags.map(formatTag).join(' '));
    console.log('');
  });

// ─── list ─────────────────────────────────────────────────────────────────────

program
  .command('list')
  .alias('ls')
  .description('List recent log entries')
  .option('-n, --limit <n>', 'Number of entries to show', '10')
  .option('-t, --tag <tag>', 'Filter by tag')
  .option('-d, --date <date>', 'Filter by date (YYYY-MM-DD or "today")')
  .option('-s, --search <query>', 'Full-text search')
  .option('--full', 'Show full entry bodies')
  .action((opts) => {
    let entries = getAllEntries();

    if (opts.tag) {
      const tag = opts.tag.toLowerCase();
      entries = entries.filter(e => e.tags.includes(tag));
    }

    if (opts.date) {
      const target = opts.date === 'today'
        ? dayjs().format('YYYY-MM-DD')
        : opts.date;
      entries = entries.filter(e => dayjs(e.createdAt).format('YYYY-MM-DD') === target);
    }

    if (opts.search) {
      const q = opts.search.toLowerCase();
      entries = entries.filter(e =>
        e.body.toLowerCase().includes(q) ||
        e.tags.some(t => t.includes(q))
      );
    }

    const limit = parseInt(opts.limit, 10);
    entries = entries.slice(0, limit);

    if (!entries.length) {
      console.log('');
      printDim('No entries found.');
      console.log('');
      return;
    }

    printHeader(`${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}`);
    for (const entry of entries) {
      console.log('');
      console.log(formatEntry(entry, { compact: !opts.full }));
    }
    console.log('');
  });

// ─── show ─────────────────────────────────────────────────────────────────────

program
  .command('show <id>')
  .description('Show a single entry by ID prefix')
  .action((id) => {
    const entries = getAllEntries();
    const entry = entries.find(e => e.id.startsWith(id));
    if (!entry) {
      printError(`No entry found with ID starting with "${id}"`);
      process.exit(1);
    }
    console.log('');
    console.log(formatEntry(entry, { compact: false }));
    console.log('');
  });

// ─── delete ───────────────────────────────────────────────────────────────────

program
  .command('delete <id>')
  .alias('rm')
  .description('Delete an entry by ID prefix')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action(async (id, opts) => {
    const entries = getAllEntries();
    const entry = entries.find(e => e.id.startsWith(id));
    if (!entry) {
      printError(`No entry found with ID starting with "${id}"`);
      process.exit(1);
    }

    console.log('');
    console.log(formatEntry(entry, { compact: true }));
    console.log('');

    if (!opts.yes) {
      const ok = await confirm({ message: 'Delete this entry?', default: false });
      if (!ok) {
        printDim('Cancelled.');
        return;
      }
    }

    deleteEntry(entry.id);
    printSuccess('Entry deleted.');
    console.log('');
  });

// ─── tags ─────────────────────────────────────────────────────────────────────

program
  .command('tags')
  .description('List all tags with entry counts')
  .action(() => {
    const entries = getAllEntries();
    const counts = new Map();
    for (const entry of entries) {
      for (const tag of entry.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }

    if (!counts.size) {
      console.log('');
      printDim('No tags found.');
      console.log('');
      return;
    }

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    printHeader('Tags');
    for (const [tag, count] of sorted) {
      const bar = '█'.repeat(Math.min(count, 20));
      console.log(`  ${formatTag(tag)}  ${chalk.dim(bar)} ${count}`);
    }
    console.log('');
  });

// ─── export ───────────────────────────────────────────────────────────────────

program
  .command('export')
  .description('Export entries to a markdown file')
  .option('-o, --output <file>', 'Output file path', `devlog-${dayjs().format('YYYY-MM-DD')}.md`)
  .option('-t, --tag <tag>', 'Export only entries with this tag')
  .option('-d, --days <n>', 'Export entries from the last N days')
  .option('--title <title>', 'Custom title for the export', 'devlog')
  .action((opts) => {
    let entries = getAllEntries();

    if (opts.tag) {
      entries = entries.filter(e => e.tags.includes(opts.tag.toLowerCase()));
    }

    if (opts.days) {
      const cutoff = dayjs().subtract(parseInt(opts.days, 10), 'day');
      entries = entries.filter(e => dayjs(e.createdAt).isAfter(cutoff));
    }

    if (!entries.length) {
      printError('No matching entries to export.');
      process.exit(1);
    }

    const md = toMarkdown(entries, { title: opts.title });
    const outPath = path.resolve(opts.output);
    fs.writeFileSync(outPath, md, 'utf8');

    console.log('');
    printSuccess(`Exported ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} to:`);
    console.log('  ' + chalk.underline(outPath));
    console.log('');
  });

// ─── stats ────────────────────────────────────────────────────────────────────

program
  .command('stats')
  .description('Show journal statistics')
  .action(() => {
    const entries = getAllEntries();

    if (!entries.length) {
      console.log('');
      printDim('No entries yet. Run: devlog add');
      console.log('');
      return;
    }

    const total = entries.length;
    const today = entries.filter(e => dayjs(e.createdAt).isSame(dayjs(), 'day')).length;
    const thisWeek = entries.filter(e => dayjs(e.createdAt).isAfter(dayjs().subtract(7, 'day'))).length;
    const allTags = entries.flatMap(e => e.tags);
    const uniqueTags = new Set(allTags).size;
    const oldest = entries[entries.length - 1];
    const avgWords = Math.round(entries.reduce((s, e) => s + e.body.split(/\s+/).length, 0) / total);

    const days = dayjs().diff(dayjs(oldest.createdAt), 'day') + 1;
    const streak = getStreak(entries);

    printHeader('Stats');
    const line = (label, value) =>
      console.log(`  ${chalk.dim(label.padEnd(22))} ${chalk.white(value)}`);

    line('Total entries', total);
    line('Today', today);
    line('This week', thisWeek);
    line('Unique tags', uniqueTags);
    line('Avg words / entry', avgWords);
    line('Days journaling', days);
    line('Current streak', `${streak} day${streak === 1 ? '' : 's'}`);
    line('Data file', getDataPath());
    console.log('');
  });

function getStreak(entries) {
  const days = new Set(entries.map(e => dayjs(e.createdAt).format('YYYY-MM-DD')));
  let streak = 0;
  let d = dayjs();
  while (days.has(d.format('YYYY-MM-DD'))) {
    streak++;
    d = d.subtract(1, 'day');
  }
  return streak;
}

program.parse();
