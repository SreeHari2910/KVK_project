import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Upload, Download, Trash2, Search, FileText } from "lucide-react";
import { NOCUploadDialog } from "@/components/NOCUploadDialog";
import { toast } from "@/hooks/use-toast";

interface NOC {
  id: string;
  clientName: string;
  nocNumber: string;
  validFrom: string;
  validTo: string;
  volume: number;
  stateCode: string;
  tradeType: "buy" | "sell";
  fileName: string;
  uploadDate: string;
  status: "active" | "expired" | "expiring-soon";
}

export default function NOCManager() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [nocs, setNocs] = useState<NOC[]>([
    {
      id: "NOC001",
      clientName: "Tata Power",
      nocNumber: "NOC/2024/001",
      validFrom: "2024-01-01",
      validTo: "2024-12-31",
      volume: 500,
      stateCode: "MH",
      tradeType: "sell",
      fileName: "tata_noc_2024.pdf",
      uploadDate: "2024-01-15",
      status: "active",
    },
    {
      id: "NOC002",
      clientName: "Adani Green",
      nocNumber: "NOC/2024/002",
      validFrom: "2024-02-01",
      validTo: "2024-11-30",
      volume: 750,
      stateCode: "GJ",
      tradeType: "buy",
      fileName: "adani_noc_2024.pdf",
      uploadDate: "2024-02-10",
      status: "active",
    },
    {
      id: "NOC003",
      clientName: "JSW Energy",
      nocNumber: "NOC/2024/003",
      validFrom: "2024-01-15",
      validTo: "2024-06-15",
      volume: 300,
      stateCode: "KA",
      tradeType: "sell",
      fileName: "jsw_noc_2024.pdf",
      uploadDate: "2024-01-20",
      status: "expiring-soon",
    },
  ]);

  const handleDelete = (id: string) => {
    setNocs(nocs.filter((noc) => noc.id !== id));
    toast({
      title: "NOC Deleted",
      description: "The NOC has been successfully deleted.",
    });
  };

  const handleDownload = (fileName: string) => {
    toast({
      title: "Downloading NOC",
      description: `Downloading ${fileName}...`,
    });
  };

  const handleUpload = (nocData: Omit<NOC, "id" | "uploadDate" | "status">) => {
    const newNoc: NOC = {
      ...nocData,
      id: `NOC${String(nocs.length + 1).padStart(3, "0")}`,
      uploadDate: new Date().toISOString().split("T")[0],
      status: "active",
    };
    setNocs([...nocs, newNoc]);
    setIsUploadOpen(false);
    toast({
      title: "NOC Uploaded",
      description: "The NOC has been successfully uploaded.",
    });
  };

  const filteredNocs = nocs.filter(
    (noc) =>
      noc.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      noc.nocNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      noc.stateCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: NOC["status"]) => {
    switch (status) {
      case "active":
        return <Badge className="bg-success/20 text-success border-success/30">Active</Badge>;
      case "expired":
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Expired</Badge>;
      case "expiring-soon":
        return <Badge className="bg-warning/20 text-warning border-warning/30">Expiring Soon</Badge>;
    }
  };

  const getTradeTypeBadge = (type: NOC["tradeType"]) => {
    return type === "buy" ? (
      <Badge className="bg-chart-1/20 text-chart-1 border-chart-1/30">Buy</Badge>
    ) : (
      <Badge className="bg-chart-2/20 text-chart-2 border-chart-2/30">Sell</Badge>
    );
  };

  const totalVolume = nocs.reduce((sum, noc) => sum + noc.volume, 0);
  const activeNocs = nocs.filter((noc) => noc.status === "active").length;
  const buyVolume = nocs.filter((noc) => noc.tradeType === "buy").reduce((sum, noc) => sum + noc.volume, 0);
  const sellVolume = nocs.filter((noc) => noc.tradeType === "sell").reduce((sum, noc) => sum + noc.volume, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">NOC Management</h1>
        <p className="text-muted-foreground mt-1">Manage No Objection Certificates for energy trading</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total NOCs</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{nocs.length}</div>
            <p className="text-xs text-muted-foreground">{activeNocs} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Volume</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalVolume} MW</div>
            <p className="text-xs text-muted-foreground">Authorized capacity</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Buy Volume</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{buyVolume} MW</div>
            <p className="text-xs text-muted-foreground">Purchase capacity</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sell Volume</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sellVolume} MW</div>
            <p className="text-xs text-muted-foreground">Sale capacity</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle>NOC Documents</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search NOCs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 w-full sm:w-[300px]"
                />
              </div>
              <Button onClick={() => setIsUploadOpen(true)} className="w-full sm:w-auto">
                <Upload className="h-4 w-4 mr-2" />
                Upload NOC
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NOC Number</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Valid From</TableHead>
                  <TableHead>Valid To</TableHead>
                  <TableHead>Volume (MW)</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredNocs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      No NOCs found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredNocs.map((noc) => (
                    <TableRow key={noc.id}>
                      <TableCell className="font-medium">{noc.nocNumber}</TableCell>
                      <TableCell>{noc.clientName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{noc.stateCode}</Badge>
                      </TableCell>
                      <TableCell>{new Date(noc.validFrom).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(noc.validTo).toLocaleDateString()}</TableCell>
                      <TableCell>{noc.volume} MW</TableCell>
                      <TableCell>{getTradeTypeBadge(noc.tradeType)}</TableCell>
                      <TableCell>{getStatusBadge(noc.status)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{noc.fileName}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload(noc.fileName)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(noc.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <NOCUploadDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        onSubmit={handleUpload}
      />
    </div>
  );
}
