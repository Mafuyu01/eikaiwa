import type { Topic } from '../types'

export default function TopicCard({ topic, compact }: { topic: Topic; compact?: boolean }) {
  return (
    <div className={`card topic ${compact ? 'compact' : ''}`}>
      <div className="topic-title">{topic.titleJa}</div>
      <div className="topic-en">{topic.title}</div>
      <p>{topic.situationJa}</p>
      <dl>
        <dt>あなた</dt>
        <dd>{topic.userRole}</dd>
        <dt>相手（AI）</dt>
        <dd>{topic.aiRole}</dd>
        <dt>目標</dt>
        <dd>{topic.goalJa}</dd>
      </dl>
    </div>
  )
}
