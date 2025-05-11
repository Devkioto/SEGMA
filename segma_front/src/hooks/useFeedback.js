import { useDispatch, useSelector } from "react-redux";
import { hideFeedback, showFeedback } from "../features/feedback/feedbackSlice";

const useFeedback = () => {
  const dispatch = useDispatch();

  const { message, type, visible } = useSelector((state) => state.feedback);
  const triggerFeedback = ({ message, type = "info", duration = 2800 }) => {
    dispatch(showFeedback({ message, type }));

    // Auto hide after duration
    setTimeout(() => {
      dispatch(hideFeedback());
    }, duration);
  };

  return { message, type, visible, triggerFeedback };
};

export default useFeedback;
