import { useEffect, useRef, useState } from 'react';

const formatTime = (totalSeconds) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const Timer = ({ expiryTime, serverTime, onExpire }) => {
  const expiryMs = new Date(expiryTime).getTime();
  const initialOffset = serverTime
    ? new Date(serverTime).getTime() - Date.now()
    : 0;

  const offsetRef = useRef(initialOffset);
  const expiredCalledRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    offsetRef.current = serverTime
      ? new Date(serverTime).getTime() - Date.now()
      : 0;
    expiredCalledRef.current = false;
  }, [expiryTime, serverTime]);

  const computeRemainingSeconds = () => {
    const remainingMs = expiryMs - (Date.now() + offsetRef.current);
    return Math.max(0, Math.ceil(remainingMs / 1000));
  };

  const [secondsLeft, setSecondsLeft] = useState(computeRemainingSeconds);

  useEffect(() => {
    const tick = () => {
      const remainingMs = expiryMs - (Date.now() + offsetRef.current);
      const nextSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
      setSecondsLeft(nextSeconds);

      if (remainingMs <= 0 && !expiredCalledRef.current) {
        expiredCalledRef.current = true;
        if (onExpireRef.current) {
          onExpireRef.current();
        }
      }
    };

    tick();
    const intervalId = setInterval(tick, 250);
    return () => clearInterval(intervalId);
  }, [expiryMs]);

  const isWarning = secondsLeft <= 60;

  return (
    <div
      className={`timer-box ${isWarning ? 'timer-warning' : ''}`}
      role="timer"
      aria-live="polite"
    >
      <span className="timer-label">Time Remaining</span>
      <span className="timer-value">{formatTime(secondsLeft)}</span>
    </div>
  );
};

export default Timer;
