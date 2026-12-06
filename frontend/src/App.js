import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { WalletProvider } from "@/lib/wallet";
import LandingPage from "@/landing/LandingPage";
import AppLayout from "@/app/AppLayout";
import DeliveryStudio from "@/app/DeliveryStudio";
import MyAgents from "@/app/MyAgents";
import DeliveryDetails from "@/app/DeliveryDetails";
import InboxPage from "@/app/InboxPage";
import HistoryPage from "@/app/HistoryPage";
import ReceiptsPage from "@/app/ReceiptsPage";
import ReceiptDetail from "@/app/ReceiptDetail";
import ENSRecords from "@/app/ENSRecords";
import SettingsPage from "@/app/SettingsPage";
import PublicReceipt from "@/app/PublicReceipt";

export default function App() {
  return (
    <WalletProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<DeliveryStudio />} />
            <Route path="agents" element={<MyAgents />} />
            <Route path="deliveries/:id" element={<DeliveryDetails />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="receipts" element={<ReceiptsPage />} />
            <Route path="receipts/:id" element={<ReceiptDetail />} />
            <Route path="ens" element={<ENSRecords />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="/receipts/:id" element={<PublicReceipt />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors style={{ fontFamily: "DM Sans" }} />
    </WalletProvider>
  );
}
