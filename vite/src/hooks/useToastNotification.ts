import { useToast } from "@chakra-ui/react";
import { useCallback } from "react";

const useToastNotification = () => {
  const toast = useToast();

  const showToast = useCallback((
    title: string,
    description: string,
    status: "success" | "error" | "warning" | "info",
    duration: number = 3000
  ) => {
    toast({
      title,
      description,
      status,
      duration,
      isClosable: true,
      position: "top-right",
    });
  }, [toast]);

  return { showToast };
};

export default useToastNotification;
