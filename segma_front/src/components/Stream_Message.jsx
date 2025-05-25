import React from "react";

const Stream_Message = ({ message }) => {
  return (
    <div className="w-full  flex items-center gap-2">
      <div className="w-[32px] h-[32px] overflow-hidden rounded-full ">
        <img
          className=" w-full h-full inset-0 object-cover object-center"
          src={message.user.avatar}
          loading="lazy"
          alt={`Avatar of ${message.user.full_name}`}
        />
      </div>
      <div className="grow h-full flex flex-col items-start ">
        <p className="font-semibold">{message.user.full_name}</p>
        <p className="text-[#4B5563]">{message.content}</p>
      </div>
    </div>
  );
};

export default Stream_Message;
