** 아래 명령으로 5월 전체(1일~31일) 전통복권 히스토리 + 추첨식을 함께 크롤링할 수 있습니다.
npm run crawl:lottery -- --historical --from 2026-05-01 --to 2026-05-31

** 하면 속도/차단 완화용으로 실행 전에 환경변수도 같이 줄 수 있어요:
LOTTERY_DELAY_MS=600 LOTTERY_BATCH=200 npm run crawl:lottery -- --historical --from 2026-05-01 --to 2026-05-31

