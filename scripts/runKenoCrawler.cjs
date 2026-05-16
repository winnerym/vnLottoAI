const { runKenoCrawlerJob } = require('./crawlers/kenoCrawler.cjs');

async function main() {
  try {
    const row = await runKenoCrawlerJob();
    const bs = row?.metadata?.big_small || {};
    console.log(
      `[keno-crawler] synced draw_date=${row.draw_date} ky=${row.metadata?.ky || '-'} nums=${(
        row.draw_numbers || []
      ).join(',')} big=${bs.big ?? '-'} small=${bs.small ?? '-'}`,
    );
    process.exit(0);
  } catch (error) {
    console.error('[keno-crawler] failed:', error?.message || error);
    process.exit(1);
  }
}

main();
