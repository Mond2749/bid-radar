"""Bid Radar E2E 전용 가상 데이터 생성기."""
import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select, text

from database.connection import SessionLocal, engine
from database.models import (
    Bid, BidAttachment, BidCategory, CollectionLog,
    Organization, RawBid,
)

DB_NAME = "bid_radar_e2e"


def main():
    if os.getenv("RUN_E2E_SEED") != "1" or engine.url.database != DB_NAME:
        raise RuntimeError("E2E 전용 DB 및 RUN_E2E_SEED=1 설정이 필요합니다.")

    now = datetime.now(ZoneInfo("Asia/Seoul")).replace(second=0, microsecond=0)
    with SessionLocal.begin() as db:
        if db.scalar(text("SELECT current_database()")) != DB_NAME:
            raise RuntimeError("잘못된 데이터베이스입니다.")
        db.execute(text("SELECT pg_advisory_xact_lock(2026121302)"))
        db.execute(text("TRUNCATE raw_bids, bid_attachments, bids, bid_categories, organizations, collection_logs, collection_checkpoints RESTART IDENTITY"))

        orgs = [Organization(code=f"E2E-ORG-{i:02}", name=f"가상 테스트기관 {i:02}") for i in range(1, 11)]
        names = ["정보보안", "소프트웨어 개발", "IT 인프라", "유지보수", "컨설팅"]
        categories = [BidCategory(code=f"E2E-CAT-{i:02}", large_name="IT 서비스", middle_name=name, name=name) for i, name in enumerate(names, 1)]
        db.add_all(orgs + categories)
        log = CollectionLog(source="G2B", status="success", total_count=115, inserted_count=115, updated_count=0, failed_count=0, started_at=now-timedelta(minutes=5), finished_at=now, window_start_at=now-timedelta(days=30), window_end_at=now)
        db.add(log)
        db.flush()

        titles = ["정보보안 SIEM Splunk QRadar 시스템 유지보수", "소프트웨어 개발 및 업무 시스템 구축", "네트워크 인프라 구축", "정보시스템 유지보수", "정보보호 컨설팅 및 보안관제"]
        def add_bid(i, order, kind, announced, start, end):
            category = (i-1) % len(categories)
            bid = Bid(source="G2B", notice_no=f"E2E-{i:05}", notice_order=f"{order:03}", title=f"[E2E] {titles[category]} {i:03}", notice_type=kind, contract_method="제한경쟁", bid_method="전자입찰", service_type="용역", budget=20_000_000+i*2_000_000, estimated_price=18_000_000+i*2_000_000, announced_at=announced, bid_start_at=start, bid_end_at=end, opening_at=end+timedelta(hours=1) if end else None, source_updated_at=announced, issuing_org_id=orgs[(i-1)%10].id, demand_org_id=orgs[i%10].id, category_id=categories[category].id, notice_url=f"https://www.g2b.go.kr/e2e/{i}")
            db.add(bid)
            db.flush()
            db.add(RawBid(bid_id=bid.id, collection_id=log.id, payload={"synthetic": True, "bidNtceNo": bid.notice_no, "bidNtceOrd": bid.notice_order, "bidNtceNm": bid.title}, collected_at=now))
            return bid

        for i in range(1, 101):
            announced = now-timedelta(days=(i-1)%29, minutes=i-1)
            if i <= 60:
                start, end = now-timedelta(days=1), now+timedelta(days=3+i%12)
            elif i <= 80:
                announced = now-timedelta(days=20+i%8)
                start, end = announced+timedelta(days=1), now-timedelta(days=1+i%5)
            elif i <= 90:
                start, end = now+timedelta(days=2), now+timedelta(days=14)
            else:
                start, end = None, None
            if start and announced > start:
                start = announced
            if i <= 10:
                add_bid(i, 0, "등록공고", announced-timedelta(days=1), start, end)
            bid = add_bid(i, 1 if i <= 10 else 0, "변경공고" if i <= 10 else "등록공고", announced, start, end)
            if i == 1:
                db.add_all([
                    BidAttachment(bid_id=bid.id, file_sequence=1, file_name="가상 제안요청서.pdf", file_url="https://www.g2b.go.kr/e2e/spec.pdf"),
                    BidAttachment(bid_id=bid.id, file_sequence=2, file_name="가상 외부 문서.pdf", file_url="https://example.invalid/e2e.pdf"),
                    BidAttachment(bid_id=bid.id, file_sequence=3, file_name=None, file_url="http://www.g2b.go.kr/e2e/blocked.pdf"),
                ])
        for i in range(101, 106):
            add_bid(i, 0, "취소공고", now-timedelta(days=2), None, None)
        db.flush()
        assert len(db.scalars(select(Bid.id)).all()) == 115
    print("E2E seed complete: 115 records / 100 valid notices")


if __name__ == "__main__":
    main()
