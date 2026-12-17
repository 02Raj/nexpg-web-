'use client';

import { feedbackKindLabel, fetchMyFeedback, markFeedbackRepliesSeen } from '@/api/feedback';
import { FeedbackForm } from '@/components/FeedbackForm';
import { NoBuilding } from '@/components/NoBuilding';
import { prettyDate } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { feedbackOwnerStatus, isOpenFeedback, unseenReplies } from '@nexpg/shared/feedback';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import styles from './feedback.module.css';

export default function FeedbackPage() {
  const { building } = useBuilding();
  const mine = useQuery({ queryKey: keys.myFeedback, queryFn: fetchMyFeedback });
  const list = mine.data ?? [];
  const unseen = unseenReplies(list);
  // Keep the "New" badge for this visit even after the replies are marked read.
  const freshIds = useRef(new Set<string>());
  for (const f of list) if (f.admin_reply && !f.reply_seen_at) freshIds.current.add(f.id);

  // Opening this page counts as reading the team's replies.
  useEffect(() => {
    if (unseen > 0) {
      markFeedbackRepliesSeen()
        .then(() => queryClient.invalidateQueries({ queryKey: keys.myFeedback }))
        .catch(() => undefined);
    }
  }, [unseen]);

  if (!building) return <NoBuilding />;

  return (
    <div className={styles.page}>
      <p className="kicker">Help us improve</p>
      <h1 className={styles.title}>Feedback</h1>
      <p className={styles.lead}>
        Bug, stuck on something, feature idea, or “this feels hectic” — tell us. It goes straight to the RunMyPG team,
        and you can see our reply here.
      </p>
      <FeedbackForm appSource="web" onSent={() => queryClient.invalidateQueries({ queryKey: keys.myFeedback })} />

      {list.length > 0 ? (
        <section className={styles.history} aria-label="Your feedback">
          <h2 className={styles.historyTitle}>Your feedback</h2>
          <ul className={styles.historyList}>
            {list.map((f) => (
              <li key={f.id} className={styles.historyItem}>
                <div className={styles.historyTop}>
                  <span className={styles.historyKind}>{feedbackKindLabel(f.kind)}</span>
                  <span className={styles.historyStatus} data-open={isOpenFeedback(f.status) ? 'true' : 'false'} data-status={f.status}>
                    {feedbackOwnerStatus(f.status)}
                  </span>
                  <span className={styles.historyDate}>{prettyDate(f.created_at.slice(0, 10))}</span>
                </div>
                <p className={styles.historyMessage}>{f.message}</p>
                {f.admin_reply ? (
                  <div className={styles.reply}>
                    <strong>
                      RunMyPG team{f.replied_at ? ` · ${prettyDate(f.replied_at.slice(0, 10))}` : ''}
                      {freshIds.current.has(f.id) ? <span className={styles.newBadge}>New</span> : null}
                    </strong>
                    <p>{f.admin_reply}</p>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
