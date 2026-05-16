import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

const CountdownTimer = ({ deadline, onExpire }) => {
  const calculateTimeLeft = () => {
    const difference = +new Date(deadline) - +new Date();
    let timeLeft = {};

    if (difference > 0) {
      timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    } else {
      if (onExpire) onExpire();
    }

    return timeLeft;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [deadline]);

  const timerComponents = [];

  Object.keys(timeLeft).forEach((interval) => {
    if (!timeLeft[interval] && interval !== 'seconds' && interval !== 'minutes') {
      return;
    }

    timerComponents.push(
      <span key={interval} className="flex items-center">
        {timeLeft[interval]}
        <span className="text-[8px] opacity-60 ml-0.5 lowercase">{interval.charAt(0)}</span>
      </span>
    );
  });

  return (
    <div className="flex items-center gap-1 font-black tabular-nums">
      {timerComponents.length ? (
        <>
          <Clock size={10} className="text-red-500 animate-pulse" />
          <div className="flex items-center gap-1.5">
             {timerComponents.map((comp, i) => (
                <React.Fragment key={i}>
                   {comp}
                   {i < timerComponents.length - 1 && <span className="opacity-30">:</span>}
                </React.Fragment>
             ))}
          </div>
        </>
      ) : (
        <span className="text-red-600">DEADLINE REACHED</span>
      )}
    </div>
  );
};

export default CountdownTimer;
