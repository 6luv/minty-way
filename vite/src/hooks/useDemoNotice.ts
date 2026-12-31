import useToastNotification from "./useToastNotification";

const useDemoNotice = () => {
  const { showToast } = useToastNotification();

  return () =>
    showToast(
      "데모에서는 실행되지 않습니다.",
      "실제 거래나 저장은 일어나지 않아요.",
      "info"
    );
};

export default useDemoNotice;
