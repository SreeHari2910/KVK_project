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
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Download, FileText, Sheet, Filter, Search, Upload, CloudUpload, X } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface Report {
  id: string;
  clientId: string;
  clientName: string;
  type: "Monthly Summary" | "Weekly Trading" | "Order Analysis" | "Market Overview" | "Custom";
  period: string;
  generatedDate: string;
  totalVolume: number;
  totalValue: number;
  totalOrders: number;
  status: "Ready" | "Processing" | "Failed";
  fileType: "pdf" | "csv" | "excel";
  fileName: string;
  fileUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
}

const Reports = () => {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [selectedClient, setSelectedClient] = useState<string>("all");
  const [selectedReportType, setSelectedReportType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [uploadForm, setUploadForm] = useState({
    clientId: "",
    reportType: "Monthly Summary",
    period: "",
    file: null as File | null,
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdminUser = user?.role === 'superadmin' || user?.role === 'manager';

  // Load reports from localStorage on component mount
  useEffect(() => {
    const savedReports = localStorage.getItem('energy_trading_reports');
    if (savedReports) {
      setReports(JSON.parse(savedReports));
    }
  }, []);

  // Save reports to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('energy_trading_reports', JSON.stringify(reports));
  }, [reports]);

  const clients = [
    { id: "all", name: "All Clients" },
    { id: "CLIENT-001", name: "Client A" },
    { id: "CLIENT-002", name: "Client B" },
    { id: "CLIENT-003", name: "Client C" },
    { id: "CLIENT-004", name: "Client D" },
  ];

  const reportTypes = ["all", "Monthly Summary", "Weekly Trading", "Order Analysis", "Market Overview", "Custom"];

  // Filter reports based on user role and filters
  const filteredReports = reports.filter((report) => {
    // Role-based filtering - clients only see their own reports
    if (!isAdminUser && report.clientId !== user?.clientId) {
      return false;
    }

    // Client filter
    if (selectedClient !== "all" && report.clientId !== selectedClient) {
      return false;
    }

    // Report type filter
    if (selectedReportType !== "all" && report.type !== selectedReportType) {
      return false;
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        report.id.toLowerCase().includes(query) ||
        report.clientName.toLowerCase().includes(query) ||
        report.type.toLowerCase().includes(query) ||
        report.period.toLowerCase().includes(query);
      
      if (!matchesSearch) return false;
    }

    return true;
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

  const handleUploadReport = () => {
    if (!uploadForm.clientId || !uploadForm.period || !uploadForm.file) {
      toast.error("Missing fields", {
        description: "Please fill all required fields and select a file",
      });
      return;
    }

    const client = clients.find(c => c.id === uploadForm.clientId);
    if (!client) return;

    const newReport: Report = {
      id: `RPT-${Date.now()}`,
      clientId: uploadForm.clientId,
      clientName: client.name,
      type: uploadForm.reportType as any,
      period: uploadForm.period,
      generatedDate: new Date().toISOString().split('T')[0],
      totalVolume: Math.floor(Math.random() * 10000) + 1000,
      totalValue: Math.floor(Math.random() * 50000) + 10000,
      totalOrders: Math.floor(Math.random() * 100) + 10,
      status: "Ready",
      fileType: uploadForm.file.name.endsWith('.pdf') ? 'pdf' : 
               uploadForm.file.name.endsWith('.csv') ? 'csv' : 'excel',
      fileName: uploadForm.file.name,
      uploadedBy: user?.username || 'system',
      uploadedAt: new Date().toISOString(),
    };

    setReports(prev => [newReport, ...prev]);
    setIsUploadDialogOpen(false);
    setUploadForm({
      clientId: "",
      reportType: "Monthly Summary",
      period: "",
      file: null,
    });
    setIsDragOver(false);

    toast.success("Report uploaded successfully", {
      description: `Report has been uploaded for ${client.name}`,
    });
  };

  const getStatusColor = (status: Report["status"]) => {
    switch (status) {
      case "Ready":
        return "bg-success/10 text-success hover:bg-success/20";
      case "Processing":
        return "bg-warning/10 text-warning hover:bg-warning/20";
      case "Failed":
        return "bg-destructive/10 text-destructive hover:bg-destructive/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleDownload = (report: Report) => {
    if (report.status !== "Ready") {
      toast.error("Report not ready", {
        description: "This report is still being processed",
      });
      return;
    }

    // Simulate file download
    toast.success(`Downloading ${report.fileType.toUpperCase()}`, {
      description: `Report ${report.fileName} is being downloaded`,
    });

    // In real implementation, this would download the actual file from the server
    const link = document.createElement('a');
    link.href = report.fileUrl || '#';
    link.download = report.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reports</h1>
          <p className="text-muted-foreground mt-1">
            {isAdminUser 
              ? "Upload and manage trading reports from IEX" 
              : "View your trading reports and analytics"
            }
          </p>
        </div>
        {isAdminUser && (
          <Button onClick={() => setIsUploadDialogOpen(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Upload Report
          </Button>
        )}
      </div>

      {/* Upload Dialog for Superadmin/Manager */}
      {isAdminUser && (
        <Card className={isUploadDialogOpen ? "border-primary" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudUpload className="w-5 h-5" />
              Upload IEX Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              </div>

              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select 
                  value={uploadForm.reportType} 
                  onValueChange={(value) => setUploadForm(prev => ({ ...prev, reportType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {reportTypes.filter(t => t !== "all").map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Period</Label>
                <Input
                  placeholder="e.g., Jan 2024, Q1 2024"
                  value={uploadForm.period}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, period: e.target.value }))}
                />
              </div>
            </div>

            {/* Drag and Drop Area */}
            <div className="mt-6 space-y-2">
              <Label>Report File</Label>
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
                onClick={handleUploadReport} 
                disabled={!uploadForm.file}
                className="flex-1"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Report
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsUploadDialogOpen(false);
                  setUploadForm({
                    clientId: "",
                    reportType: "Monthly Summary",
                    period: "",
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

      {/* Filters Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Client Filter - Only for superadmin/manager */}
            {isAdminUser && (
              <div className="space-y-2">
                <Label>Client</Label>
                <Select value={selectedClient} onValueChange={setSelectedClient}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Report Type Filter */}
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type === "all" ? "All Types" : type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Search */}
            <div className="space-y-2">
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search reports..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reports Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {isAdminUser ? "All Reports" : "My Reports"} 
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({filteredReports.length} reports)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Report ID</TableHead>
                  {isAdminUser && <TableHead className="font-semibold">Client</TableHead>}
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold">Period</TableHead>
                  <TableHead className="font-semibold">Uploaded</TableHead>
                  <TableHead className="font-semibold">Volume (MWh)</TableHead>
                  <TableHead className="font-semibold">Value (₹)</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">File Type</TableHead>
                  <TableHead className="font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.length === 0 ? (
                  <TableRow>
                    <TableCell 
                      colSpan={isAdminUser ? 10 : 9} 
                      className="text-center py-8 text-muted-foreground"
                    >
                      {isAdminUser 
                        ? "No reports uploaded yet. Upload IEX reports to see them here."
                        : "No reports available for your account yet."
                      }
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredReports.map((report) => (
                    <TableRow key={report.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium">{report.id}</TableCell>
                      {isAdminUser && <TableCell>{report.clientName}</TableCell>}
                      <TableCell>{report.type}</TableCell>
                      <TableCell>{report.period}</TableCell>
                      <TableCell>{format(new Date(report.uploadedAt), "PP")}</TableCell>
                      <TableCell>{report.totalVolume.toLocaleString()}</TableCell>
                      <TableCell>₹{report.totalValue.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(report.status)}>
                          {report.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase">
                          {report.fileType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownload(report)}
                            disabled={report.status !== "Ready"}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            Download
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

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{filteredReports.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ready</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-success">
              {filteredReports.filter((r) => r.status === "Ready").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-accent">
              {filteredReports.reduce((sum, r) => sum + r.totalVolume, 0).toLocaleString()} MWh
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-secondary">
              ₹{filteredReports.reduce((sum, r) => sum + r.totalValue, 0).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Reports;