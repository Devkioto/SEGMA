import { useEffect, useRef } from "react";
import Stream_Message from "./Stream_Message";

const MessageList = ({ messages }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    // Auto-scroll to bottom of container
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[300px] flex flex-col gap-2.5 p-4 overflow-y-auto rounded-lg bg-white shadow-xl">
      {messages.map((message) => (
        <Stream_Message key={message.id} message={message} />
      ))}
    </div>
  );
};

export default MessageList;
