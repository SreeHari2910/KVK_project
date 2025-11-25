import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface NOCUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    clientName: string;
    nocNumber: string;
    validFrom: string;
    validTo: string;
    volume: number;
    stateCode: string;
    tradeType: "buy" | "sell";
    fileName: string;
  }) => void;
}

const stateCodes = [
  "AN", "AP", "AR", "AS", "BR", "CH", "CT", "DD", "DL", "DN", "GA", "GJ", "HP", 
  "HR", "JH", "JK", "KA", "KL", "LA", "LD", "MH", "ML", "MN", "MP", "MZ", "NL", 
  "OR", "PB", "PY", "RJ", "SK", "TN", "TG", "TR", "UP", "UT", "WB"
];

export function NOCUploadDialog({ open, onOpenChange, onSubmit }: NOCUploadDialogProps) {
  const [formData, setFormData] = useState({
    clientName: "",
    nocNumber: "",
    validFrom: "",
    validTo: "",
    volume: "",
    stateCode: "",
    tradeType: "buy" as "buy" | "sell",
    fileName: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast({
          title: "Invalid File Type",
          description: "Please upload a PDF file",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
      setFormData({ ...formData, fileName: file.name });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.clientName || !formData.nocNumber || !formData.validFrom || 
        !formData.validTo || !formData.volume || !formData.stateCode || !selectedFile) {
      toast({
        title: "Missing Fields",
        description: "Please fill all required fields and upload a file",
        variant: "destructive",
      });
      return;
    }

    if (new Date(formData.validFrom) >= new Date(formData.validTo)) {
      toast({
        title: "Invalid Date Range",
        description: "Valid From date must be before Valid To date",
        variant: "destructive",
      });
      return;
    }

    if (parseFloat(formData.volume) <= 0) {
      toast({
        title: "Invalid Volume",
        description: "Volume must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    onSubmit({
      ...formData,
      volume: parseFloat(formData.volume),
    });

    // Reset form
    setFormData({
      clientName: "",
      nocNumber: "",
      validFrom: "",
      validTo: "",
      volume: "",
      stateCode: "",
      tradeType: "buy",
      fileName: "",
    });
    setSelectedFile(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload NOC Document</DialogTitle>
          <DialogDescription>
            Upload a No Objection Certificate with trading authorization details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name *</Label>
              <Input
                id="clientName"
                value={formData.clientName}
                onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                placeholder="Enter client name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nocNumber">NOC Number *</Label>
              <Input
                id="nocNumber"
                value={formData.nocNumber}
                onChange={(e) => setFormData({ ...formData, nocNumber: e.target.value })}
                placeholder="NOC/2024/XXX"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="validFrom">Valid From *</Label>
              <Input
                id="validFrom"
                type="date"
                value={formData.validFrom}
                onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="validTo">Valid To *</Label>
              <Input
                id="validTo"
                type="date"
                value={formData.validTo}
                onChange={(e) => setFormData({ ...formData, validTo: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="volume">Volume (MW) *</Label>
              <Input
                id="volume"
                type="number"
                step="0.01"
                value={formData.volume}
                onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                placeholder="Enter volume in MW"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stateCode">State Code *</Label>
              <Select
                value={formData.stateCode}
                onValueChange={(value) => setFormData({ ...formData, stateCode: value })}
              >
                <SelectTrigger id="stateCode">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {stateCodes.map((code) => (
                    <SelectItem key={code} value={code}>
                      {code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tradeType">Trade Type *</Label>
            <Select
              value={formData.tradeType}
              onValueChange={(value: "buy" | "sell") => setFormData({ ...formData, tradeType: value })}
            >
              <SelectTrigger id="tradeType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="buy">Buy</SelectItem>
                <SelectItem value="sell">Sell</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="file">Upload NOC File (PDF) *</Label>
            <div className="flex items-center gap-2">
              <Input
                id="file"
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              {selectedFile && (
                <span className="text-sm text-muted-foreground">{selectedFile.name}</span>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <Upload className="h-4 w-4 mr-2" />
              Upload NOC
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
