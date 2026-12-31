interface Window {
  // 데모에서 허용하는 지갑 요청은 주소 조회뿐이다.
  ethereum?: {
    request(args: {
      method: "eth_requestAccounts" | "eth_accounts";
    }): Promise<string[]>;
  };
}

interface IDatePicker {
  label: string;
  selectedDate: number;
  onChange: (number) => void;
  pickerOpen: boolean;
  onClickPicker: () => void;
  onClosePicker: () => void;
  minDate: Date;
  minTime: Date;
}
