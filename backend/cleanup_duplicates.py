
from sqlalchemy.orm import Session
from database import SessionLocal
import models

db = SessionLocal()

try:
    opportunities = db.query(models.Opportunity).order_by(
        models.Opportunity.id
    ).all()

    seen = set()
    deleted = 0

    for item in opportunities:
        key = (
            item.title.strip().lower(),
            item.company.strip().lower(),
            item.category.strip().lower(),
            item.skills.strip().lower(),
            item.deadline
        )

        if key in seen:
            db.delete(item)
            deleted += 1
        else:
            seen.add(key)

    db.commit()

    print("Duplicate opportunities removed:", deleted)

finally:
    db.close()
