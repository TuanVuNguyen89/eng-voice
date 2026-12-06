import Mascot from './Mascot';

// One line of the chat log: Sao's messages sit left with the mascot, the learner's sit right.
// `sender` is the message role, "user" or "assistant". `children` goes inside the bubble,
// `after` under it (the feedback card).
export default function MessageRow({ sender, mood = 'idle', bubbleClass = '', after, children }) {
  return (
    <div className={`msg-row ${sender}`}>
      {sender === 'assistant' && <Mascot mood={mood} size={36} />}
      <div className="msg-col">
        <span className="who">{sender === 'user' ? 'You' : 'Sao'}</span>
        <div className={`msg ${sender} ${bubbleClass}`.trim()}>{children}</div>
        {after}
      </div>
    </div>
  );
}
