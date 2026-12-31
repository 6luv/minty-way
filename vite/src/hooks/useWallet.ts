import { useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";

export const useWallet = () => useOutletContext<OutletContext>();
