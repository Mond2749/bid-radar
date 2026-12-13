
from sqlalchemy import select, delete, func
from sqlalchemy.dialects.postgresql import insert

from .models import (
    Organization,
    BidCategory,
    Bid,
    BidAttachment,
    RawBid,
)

from collectors.g2b.normalizer import (
    normalize_bid,
    normalize_organization,
    normalize_category,
    normalize_attachments,
)


def upsert_organization(session, data):
    if not data["code"] or not data["name"]:
        return None

    stmt = insert(Organization).values(**data)

    stmt = stmt.on_conflict_do_update(
        index_elements=["code"],
        set_={
            "name": stmt.excluded.name,
        },
    ).returning(Organization.id)

    return session.execute(stmt).scalar_one()


def upsert_category(session, data):
    if not data["code"]:
        return None

    stmt = insert(BidCategory).values(**data)

    stmt = stmt.on_conflict_do_update(
        index_elements=["code"],
        set_={
            "large_name": stmt.excluded.large_name,
            "middle_name": stmt.excluded.middle_name,
            "name": stmt.excluded.name,
        },
    ).returning(BidCategory.id)

    return session.execute(stmt).scalar_one()


def sanitize_raw(raw):
    excluded = {
        "ntceInsttOfclNm",
        "ntceInsttOfclTelNo",
        "ntceInsttOfclEmailAdrs",
        "dminsttOfclEmailAdrs",
        "exctvNm",
    }

    return {
        key: value
        for key, value in raw.items()
        if key not in excluded
    }


def save_bid(session, raw, collection_id):
    data = normalize_bid(raw)

    data["issuing_org_id"] = upsert_organization(
        session,
        normalize_organization(raw),
    )

    data["demand_org_id"] = upsert_organization(
        session,
        normalize_organization(raw, demand=True),
    )

    data["category_id"] = upsert_category(
        session,
        normalize_category(raw),
    )

    stmt = insert(Bid).values(**data)

    inserted_id = session.execute(
        stmt.on_conflict_do_nothing(
            constraint="uq_bid_source_notice_order"
        ).returning(Bid.id)
    ).scalar_one_or_none()

    if inserted_id is not None:
        bid_id = inserted_id
        status = "inserted"

    else:
        update_values = {
            key: getattr(stmt.excluded, key)
            for key in data
            if key not in (
                "source",
                "notice_no",
                "notice_order",
            )
        }

        update_values["updated_at"] = func.now()

        update_stmt = stmt.on_conflict_do_update(
            constraint="uq_bid_source_notice_order",
            set_=update_values,
        ).returning(Bid.id)

        bid_id = session.execute(
            update_stmt
        ).scalar_one()

        status = "updated"

    session.execute(
        delete(BidAttachment).where(
            BidAttachment.bid_id == bid_id
        )
    )

    for attachment in normalize_attachments(raw):
        session.add(
            BidAttachment(
                bid_id=bid_id,
                **attachment,
            )
        )

    session.add(
        RawBid(
            bid_id=bid_id,
            collection_id=collection_id,
            payload=sanitize_raw(raw),
        )
    )

    session.flush()

    return status