const { runCrawlerJob } = require('./crawlers/minhngocCrawler.cjs');

async function main() {
  try {
    const results = await runCrawlerJob();
    console.log(`[lottery-crawler] synced ${results.length} rows`);
    const maxLog = Number(process.env.LOTTERY_LOG_ROWS || '50');
    for (let i = 0; i < Math.min(results.length, maxLog); i += 1) {
      const row = results[i];
      const nums = (row.draw_numbers || []).join(',');
      const setCount =
        Array.isArray(row.draw_number_sets) &&
        typeof row.draw_number_sets.length === 'number'
          ? row.draw_number_sets.length
          : 0;
      const prov =
        row.result_type === 'traditional'
          ? ` | ${row.province || '(region)'}`
          : '';
      console.log(
        `${row.result_type} | ${row.region_key || '-'}${prov} | ${row.draw_date} | draw_nums=${nums} | sets=${setCount}`,
      );
    }
    if (results.length > maxLog) {
      console.log(`[lottery-crawler] … (${results.length - maxLog}행 생략, LOTTERY_LOG_ROWS 로 조정)`);
    }
    process.exit(0);
  } catch (error) {
    console.error('[lottery-crawler] failed:', error.message);
    process.exit(1);
  }
}

main();
