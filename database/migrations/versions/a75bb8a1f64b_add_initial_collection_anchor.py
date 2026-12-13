"""add initial collection anchor

Revision ID: a75bb8a1f64b
Revises: 28d8cdf431da
Create Date: 2026-12-13 12:02:50.038212
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a75bb8a1f64b"

down_revision: Union[
    str, Sequence[str], None
] = "28d8cdf431da"

branch_labels: Union[
    str, Sequence[str], None
] = None

depends_on: Union[
    str, Sequence[str], None
] = None


def upgrade() -> None:

    op.add_column(
        "collection_checkpoints",
        sa.Column(
            "initial_start_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
    )

    op.alter_column(
        "collection_checkpoints",
        "last_collected_at",
        existing_type=sa.DateTime(timezone=True),
        nullable=True,
    )


def downgrade() -> None:

    op.alter_column(
        "collection_checkpoints",
        "last_collected_at",
        existing_type=sa.DateTime(timezone=True),
        nullable=False,
    )

    op.drop_column(
        "collection_checkpoints",
        "initial_start_at",
    )