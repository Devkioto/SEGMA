import { useEffect, useState } from "react";

export const useAuctionTimer = ({ endsAt }) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const end = new Date(endsAt);
      const diff = end - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000); // update every second

    return () => clearInterval(interval);
  }, [endsAt]);

  return {
    hours: timeLeft.hours.toString().padStart(2, "0"),
    minutes: timeLeft.minutes.toString().padStart(2, "0"),
    seconds: timeLeft.seconds.toString().padStart(2, "0"),
  }
};