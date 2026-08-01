import { useEffect, useState } from "react";

export default function Countdown({ startedAt, seconds }) {
  const calculate = () => Math.max(0, Math.ceil((startedAt + seconds * 1000 - Date.now()) / 1000));
  const [remaining, setRemaining] = useState(calculate);

  useEffect(() => {
    setRemaining(calculate());
    const interval = setInterval(() => setRemaining(calculate()), 250);
    return () => clearInterval(interval);
  }, [startedAt, seconds]);

  const progress = seconds ? Math.max(0, Math.min(100, (remaining / seconds) * 100)) : 0;
  return (
    <div className="countdown" aria-label={`${remaining} seconds remaining`}>
      <div className="countdown-value">{remaining}</div>
      <div className="timer-track"><span style={{ width: `${progress}%` }} /></div>
    </div>
  );
}
