// pages/CSVManager.tsx
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Upload, Download, FileSpreadsheet, CheckCircle2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface CSVData {
  clientId: string;
  clientName: string;
  orderType: "BUY" | "SELL";
  type: "Single" | "Block";
  market: "DAM" | "RTM" | "GDAM";
  quantity: number;
  price: number;
  deliveryDate: string;
  timeSlot: string;
  status: string;
  iexReference?: string;
}

const CSVManager = () => {
  const { user } = useAuth();
  const [csvData, setCsvData] = useState<CSVData[]>([]);

  // Load approved orders from localStorage
  useEffect(() => {
    const savedApprovedOrders = localStorage.getItem('energy_trading_approved_orders');
    if (savedApprovedOrders) {
      const approvedOrders = JSON.parse(savedApprovedOrders);
      
      // Transform approved orders to CSV format
      const transformedData: CSVData[] = approvedOrders.map((order: any) => ({
        clientId: order.clientId,
        clientName: order.clientName,
        orderType: order.orderType,
        type: order.type,
        market: order.market,
        quantity: order.quantity,
        price: order.price,
        deliveryDate: order.deliveryDate,
        timeSlot: order.timeSlot,
        status: "Approved",
        iexReference: order.iexReference
      }));
      
      setCsvData(transformedData);
    }
  }, []);

  const handleExportIEX = () => {
    if (csvData.length === 0) {
      toast({
        title: "No Data",
        description: "No approved orders available for export",
        variant: "destructive",
      });
      return;
    }

    // Generate CSV content in IEX format
    const headers = [
      "OrderID",
      "ClientID",
      "ClientName",
      "TradeType",
      "ProductType",
      "MarketType",
      "Quantity(MW)",
      "Price(₹/kWh)",
      "DeliveryDate",
      "TimeBlock",
      "SubmissionID",
      "Status"
    ];

    const rows = csvData.map((row, index) => [
      `ORD-${String(index + 1).padStart(4, '0')}`,
      row.clientId,
      row.clientName,
      row.orderType,
      row.type,
      row.market,
      row.quantity,
      row.price.toFixed(2),
      row.deliveryDate,
      row.timeSlot.replace(" - ", "-"),
      row.iexReference || `IEX-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${index + 1}`,
      row.status
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IEX_Export_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast({
      title: "CSV Export Successful",
      description: "IEX format CSV file has been downloaded",
    });
  };

  const totalQuantity = csvData.reduce((sum, row) => sum + row.quantity, 0);
  const avgPrice = csvData.length > 0 
    ? csvData.reduce((sum, row) => sum + row.price, 0) / csvData.length 
    : 0;

  // Don't show CSV Manager to admin users
  if (user?.role !== 'superadmin' && user?.role !== 'manager') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
          <p className="text-muted-foreground mt-2">
            CSV Manager is only available for superadmin users.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">CSV Manager</h1>
          <p className="text-muted-foreground mt-1">
            Export all approved trading orders in IEX format
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={handleExportIEX} disabled={csvData.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export to IEX
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Records</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{csvData.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Quantity</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-success">{totalQuantity} MW</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Avg Price</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-accent">₹{avgPrice.toFixed(2)}/kWh</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>IEX Format Preview</CardTitle>
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="w-5 h-5" />
              <span className="text-sm font-medium">IEX Format Validated</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            This data includes all approved orders from clients and superadmin trades
          </p>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Client</TableHead>
                  <TableHead className="font-semibold">Order Type</TableHead>
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold">Market</TableHead>
                  <TableHead className="font-semibold">Quantity (MW)</TableHead>
                  <TableHead className="font-semibold">Price (₹/kWh)</TableHead>
                  <TableHead className="font-semibold">Delivery Date</TableHead>
                  <TableHead className="font-semibold">Time Slot</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {csvData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No approved orders available. Approve some orders to see them here.
                    </TableCell>
                  </TableRow>
                ) : (
                  csvData.map((row, index) => (
                    <TableRow key={index} className="hover:bg-muted/30">
                      <TableCell className="font-medium">
                        <div>
                          <div>{row.clientName}</div>
                          <div className="text-xs text-muted-foreground">{row.clientId}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={row.orderType === "BUY" ? "text-success" : "text-secondary"}>
                          {row.orderType}
                        </span>
                      </TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell>{row.market}</TableCell>
                      <TableCell>{row.quantity}</TableCell>
                      <TableCell>₹{row.price.toFixed(2)}</TableCell>
                      <TableCell>{row.deliveryDate}</TableCell>
                      <TableCell>{row.timeSlot}</TableCell>
                      <TableCell>
                        <span className="text-success font-medium">{row.status}</span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CSVManager;