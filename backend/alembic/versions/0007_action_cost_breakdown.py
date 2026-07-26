"""add real scoring-cost breakdown to agent_actions

Revision ID: 0007_action_cost_breakdown
Revises: 0006_users
Create Date: 2026-07-25

Two nullable columns capturing the real risk-scoring LLM cost (from actual
token usage) and what that call would have cost on the premium model. Their
difference is the real, list-price cost that auto-downgrade avoided. Additive:
no existing column or endpoint response shape changes.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0007_action_cost_breakdown"
down_revision: Union[str, None] = "0006_users"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("agent_actions", sa.Column("scoring_cost_usd", sa.Float(), nullable=True))
    op.add_column(
        "agent_actions", sa.Column("scoring_cost_premium_usd", sa.Float(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("agent_actions", "scoring_cost_premium_usd")
    op.drop_column("agent_actions", "scoring_cost_usd")
