
from sqlalchemy import (
    BigInteger,
    String,
    Text,
    Integer,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .connection import Base


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    code = mapped_column(
        String(50), unique=True, nullable=False
    )
    name = mapped_column(String(255), nullable=False)


class BidCategory(Base):
    __tablename__ = "bid_categories"

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    code = mapped_column(
        String(50), unique=True, nullable=False
    )
    large_name = mapped_column(String(255))
    middle_name = mapped_column(String(255))
    name = mapped_column(String(255))


class Bid(Base):
    __tablename__ = "bids"

    __table_args__ = (
        UniqueConstraint(
            "source",
            "notice_no",
            "notice_order",
            name="uq_bid_source_notice_order",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )

    source = mapped_column(
        String(30), nullable=False, server_default="G2B"
    )

    notice_no = mapped_column(
        String(50), nullable=False
    )
    notice_order = mapped_column(
        String(10), nullable=False
    )
    title = mapped_column(Text, nullable=False)

    notice_type = mapped_column(String(100))
    contract_method = mapped_column(String(100))
    bid_method = mapped_column(String(100))
    service_type = mapped_column(String(100))

    budget = mapped_column(BigInteger)
    estimated_price = mapped_column(BigInteger)

    announced_at = mapped_column(
        DateTime(timezone=True)
    )
    bid_start_at = mapped_column(
        DateTime(timezone=True)
    )
    bid_end_at = mapped_column(
        DateTime(timezone=True), index=True
    )
    opening_at = mapped_column(
        DateTime(timezone=True)
    )
    source_updated_at = mapped_column(
        DateTime(timezone=True)
    )

    issuing_org_id = mapped_column(
        ForeignKey("organizations.id"), index=True
    )
    demand_org_id = mapped_column(
        ForeignKey("organizations.id"), index=True
    )
    category_id = mapped_column(
        ForeignKey("bid_categories.id"), index=True
    )

    notice_url = mapped_column(Text)

    created_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


class BidAttachment(Base):
    __tablename__ = "bid_attachments"

    __table_args__ = (
        UniqueConstraint(
            "bid_id",
            "file_sequence",
            name="uq_bid_attachment_sequence",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    bid_id = mapped_column(
        ForeignKey("bids.id", ondelete="CASCADE"),
        nullable=False,
    )
    file_sequence = mapped_column(
        Integer, nullable=False
    )
    file_name = mapped_column(Text)
    file_url = mapped_column(Text, nullable=False)


class CollectionLog(Base):
    __tablename__ = "collection_logs"

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )

    source = mapped_column(
        String(30), nullable=False
    )
    status = mapped_column(
        String(30), nullable=False
    )

    total_count = mapped_column(
        Integer, server_default="0", nullable=False
    )
    inserted_count = mapped_column(
        Integer, server_default="0", nullable=False
    )
    updated_count = mapped_column(
        Integer, server_default="0", nullable=False
    )
    failed_count = mapped_column(
        Integer, server_default="0", nullable=False
    )

    started_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    finished_at = mapped_column(
        DateTime(timezone=True)
    )
    window_start_at = mapped_column(
        DateTime(timezone=True)
    )

    window_end_at = mapped_column(
        DateTime(timezone=True)
    )
    error_message = mapped_column(Text)

    


class RawBid(Base):
    __tablename__ = "raw_bids"

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True
    )
    bid_id = mapped_column(
        ForeignKey("bids.id"), nullable=False, index=True
    )
    collection_id = mapped_column(
        ForeignKey("collection_logs.id"),
        nullable=False,
        index=True,
    )
    payload = mapped_column(JSONB, nullable=False)

    collected_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

class CollectionCheckpoint(Base):
    __tablename__ = "collection_checkpoints"

    source: Mapped[str] = mapped_column(
        String(50),
        primary_key=True,
    )

    last_collected_at = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    initial_start_at = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    updated_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )