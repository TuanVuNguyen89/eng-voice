"""Set a learner's plan by hand, until payments do it:

python -m app.cli.plans <username>                    show the plan and today's use
python -m app.cli.plans <username> premium [days]     premium, for `days` days (no end without it)
python -m app.cli.plans <username> free               back to free
"""

import datetime as dt
import sys

from sqlalchemy import select

from ..core.db import SessionLocal
from ..models import User
from ..services import limits


def main(argv: list[str]) -> int:
    if not argv or len(argv) > 3 or (len(argv) > 1 and argv[1] not in limits.PLANS):
        print(__doc__.strip(), file=sys.stderr)
        return 2
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == argv[0]))
        if not user:
            print(f"No user named {argv[0]!r}", file=sys.stderr)
            return 1
        if len(argv) > 1:
            user.plan = argv[1]
            days = int(argv[2]) if len(argv) > 2 else 0
            user.plan_until = dt.datetime.now(dt.UTC) + dt.timedelta(days=days) if days else None
            db.commit()
        u = limits.usage(db, user)
        until = f" until {u['plan_until']}" if u["plan_until"] else ""
        print(f"{user.username}: {u['plan']}{until}, {u['used_today']}/{u['daily_limit'] or '∞'} AI today")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
