import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, Search, Upload, CloudUpload, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface Invoice {
  id: string;
  clientId: string;
  clientName: string;
  billingPeriod: string;
  invoiceDate: string;
  dueDate: string;
  totalEnergy: number;
  totalAmount: number;
  tradingCharges: number;
  transmissionCharges: number;
  otherCharges: number;
  status: "Paid" | "Unpaid" | "Overdue";
  fileType: "pdf" | "csv" | "excel";
  fileName: string;
  fileUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
}

const Invoices = () => {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [uploadForm, setUploadForm] = useState({
    clientId: "",
    billingPeriod: "",
    invoiceDate: "",
    dueDate: "",
    totalAmount: "",
    file: null as File | null,
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdminUser = user?.role === 'superadmin' || user?.role === 'manager';

  // Load invoices from localStorage on component mount
  useEffect(() => {
    const savedInvoices = localStorage.getItem('energy_trading_invoices');
    if (savedInvoices) {
      setInvoices(JSON.parse(savedInvoices));
    }
  }, []);

  // Save invoices to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('energy_trading_invoices', JSON.stringify(invoices));
  }, [invoices]);

  const clients = [
    { id: "all", name: "All Clients" },
    { id: "CLIENT-001", name: "Client A" },
    { id: "CLIENT-002", name: "Client B" },
    { id: "CLIENT-003", name: "Client C" },
    { id: "CLIENT-004", name: "Client D" },
  ];

  // Filter invoices based on user role and filters
  const filteredInvoices = invoices.filter((invoice) => {
    // Role-based filtering - clients only see their own invoices
    if (!isAdminUser && invoice.clientId !== user?.clientId) {
      return false;
    }

    // Status filter
    if (statusFilter !== "all" && invoice.status.toLowerCase() !== statusFilter) {
      return false;
    }

    // Search filter
    const matchesSearch = 
      invoice.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.billingPeriod.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (validateFile(file)) {
        setUploadForm(prev => ({ ...prev, file }));
        toast.success("File ready for upload", {
          description: `${file.name} has been selected`,
        });
      }
    }
  };

  const validateFile = (file: File): boolean => {
    const validTypes = ['.pdf', '.csv', '.xlsx', '.xls'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!validTypes.includes(fileExtension)) {
      toast.error("Invalid file type", {
        description: "Please upload PDF, CSV, or Excel files only",
      });
      return false;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      toast.error("File too large", {
        description: "Please upload files smaller than 10MB",
      });
      return false;
    }

    return true;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      setUploadForm(prev => ({ ...prev, file }));
    }
  };

  const handleRemoveFile = () => {
    setUploadForm(prev => ({ ...prev, file: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadInvoice = () => {
    if (!uploadForm.clientId || !uploadForm.billingPeriod || !uploadForm.invoiceDate || !uploadForm.dueDate || !uploadForm.file) {
      toast.error("Missing fields", {
        description: "Please fill all required fields and select a file",
      });
      return;
    }

    const client = clients.find(c => c.id === uploadForm.clientId);
    if (!client) return;

    const totalAmount = parseFloat(uploadForm.totalAmount) || Math.floor(Math.random() * 200000) + 50000;
    const totalEnergy = Math.floor(totalAmount / 420); // Mock energy calculation

    const newInvoice: Invoice = {
      id: `INV-${Date.now()}`,
      clientId: uploadForm.clientId,
      clientName: client.name,
      billingPeriod: uploadForm.billingPeriod,
      invoiceDate: uploadForm.invoiceDate,
      dueDate: uploadForm.dueDate,
      totalEnergy,
      totalAmount,
      tradingCharges: totalAmount * 0.02, // 2% trading charges
      transmissionCharges: totalAmount * 0.015, // 1.5% transmission charges
      otherCharges: totalAmount * 0.005, // 0.5% other charges
      status: new Date(uploadForm.dueDate) < new Date() ? "Overdue" : "Unpaid",
      fileType: uploadForm.file.name.endsWith('.pdf') ? 'pdf' : 
               uploadForm.file.name.endsWith('.csv') ? 'csv' : 'excel',
      fileName: uploadForm.file.name,
      uploadedBy: user?.username || 'system',
      uploadedAt: new Date().toISOString(),
    };

    setInvoices(prev => [newInvoice, ...prev]);
    setIsUploadDialogOpen(false);
    setUploadForm({
      clientId: "",
      billingPeriod: "",
      invoiceDate: "",
      dueDate: "",
      totalAmount: "",
      file: null,
    });
    setIsDragOver(false);

    toast.success("Invoice uploaded successfully", {
      description: `Invoice has been uploaded for ${client.name}`,
    });
  };

  const getStatusColor = (status: Invoice["status"]) => {
    switch (status) {
      case "Paid":
        return "bg-success/10 text-success hover:bg-success/20";
      case "Overdue":
        return "bg-destructive/10 text-destructive hover:bg-destructive/20";
      case "Unpaid":
        return "bg-warning/10 text-warning hover:bg-warning/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleDownload = (invoice: Invoice) => {
    // Simulate file download
    toast.success(`Downloading ${invoice.fileType.toUpperCase()}`, {
      description: `Invoice ${invoice.fileName} is being downloaded`,
    });

    // In real implementation, this would download the actual file from the server
    const link = document.createElement('a');
    link.href = invoice.fileUrl || '#';
    link.download = invoice.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidInvoices = invoices.filter((inv) => inv.status === "Paid").length;
  const unpaidInvoices = invoices.filter((inv) => inv.status === "Unpaid").length;
  const overdueInvoices = invoices.filter((inv) => inv.status === "Overdue").length;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Invoices</h1>
          <p className="text-muted-foreground mt-1">
            {isAdminUser 
              ? "Upload and manage client invoices from IEX" 
              : "View and download your trading invoices"
            }
          </p>
        </div>
        {/* {isAdminUser && (
          <Button onClick={() => setIsUploadDialogOpen(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Upload Invoice
          </Button>
        )} */}
      </div>

      {/* Upload Dialog for Superadmin/Manager */}
      {isAdminUser && (
        <Card className={isUploadDialogOpen ? "border-primary" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudUpload className="w-5 h-5" />
              Upload IEX Invoice
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Client</Label>
                <Select 
                  value={uploadForm.clientId} 
                  onValueChange={(value) => setUploadForm(prev => ({ ...prev, clientId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.filter(c => c.id !== "all").map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div> */}

              {/* <div className="space-y-2">
                <Label>Billing Period</Label>
                <Input
                  placeholder="e.g., Jan 2024"
                  value={uploadForm.billingPeriod}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, billingPeriod: e.target.value }))}
                />
              </div> */}

              {/* <div className="space-y-2">
                <Label>Invoice Date</Label>
                <Input
                  type="date"
                  value={uploadForm.invoiceDate}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, invoiceDate: e.target.value }))}
                />
              </div> */}

              {/* <div className="space-y-2">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  value={uploadForm.dueDate}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div> */}
            {/* </div> */}

            {/* <div className="mt-4 space-y-2">
              <Label>Total Amount (₹)</Label>
              <Input
                type="number"
                placeholder="Enter total amount"
                value={uploadForm.totalAmount}
                onChange={(e) => setUploadForm(prev => ({ ...prev, totalAmount: e.target.value }))}
              />
            </div> */}

            {/* Drag and Drop Area */}
            <div className="mt-6 space-y-2">
              <Label>Invoice File</Label>
              <div
                className={cn(
                  "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
                  isDragOver
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 hover:bg-muted/50",
                  uploadForm.file && "border-success bg-success/5"
                )}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.csv,.xlsx,.xls"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                
                {uploadForm.file ? (
                  <div className="flex flex-col items-center gap-2">
                    <FileText className="w-8 h-8 text-success" />
                    <div className="text-sm font-medium text-success">
                      {uploadForm.file.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {(uploadForm.file.size / 1024 / 1024).toFixed(2)} MB
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFile();
                      }}
                      className="mt-2"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Remove File
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <CloudUpload className="w-8 h-8 text-muted-foreground" />
                    <div className="text-sm font-medium">
                      {isDragOver ? "Drop file here" : "Click to upload or drag and drop"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      PDF, CSV, Excel files up to 10MB
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button 
                onClick={handleUploadInvoice} 
                disabled={!uploadForm.file}
                className="flex-1"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Invoice
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsUploadDialogOpen(false);
                  setUploadForm({
                    clientId: "",
                    billingPeriod: "",
                    invoiceDate: "",
                    dueDate: "",
                    totalAmount: "",
                    file: null,
                  });
                  setIsDragOver(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">
              ₹{(totalRevenue / 1000).toFixed(1)}k
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-success">{paidInvoices}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Unpaid</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-warning">{unpaidInvoices}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-destructive">{overdueInvoices}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {isAdminUser ? "All Invoices" : "My Invoices"}
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({filteredInvoices.length} invoices)
            </span>
          </CardTitle>
          <div className="flex gap-4 mt-4">
            <div className="flex-1">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by client, invoice ID, or period..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-48">
              <Label htmlFor="status">Status Filter</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Invoice ID</TableHead>
                  {isAdminUser && <TableHead className="font-semibold">Client</TableHead>}
                  <TableHead className="font-semibold">Period</TableHead>
                  <TableHead className="font-semibold">Invoice Date</TableHead>
                  <TableHead className="font-semibold">Due Date</TableHead>
                  <TableHead className="font-semibold">Energy (MWh)</TableHead>
                  <TableHead className="font-semibold">Amount</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">File Type</TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium">{invoice.id}</TableCell>
                    {isAdminUser && <TableCell>{invoice.clientName}</TableCell>}
                    <TableCell>{invoice.billingPeriod}</TableCell>
                    <TableCell>{invoice.invoiceDate}</TableCell>
                    <TableCell>{invoice.dueDate}</TableCell>
                    <TableCell>{invoice.totalEnergy}</TableCell>
                    <TableCell className="font-semibold">
                      ₹{invoice.totalAmount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(invoice.status)}>
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase">
                        {invoice.fileType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownload(invoice)}
                        >
                          <Download className="w-4 h-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Invoices;