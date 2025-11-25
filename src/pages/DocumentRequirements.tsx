// pages/DocumentRequirements.tsx
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Upload, Download, FileText, CheckCircle, XCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface DocumentRequirement {
  id: string;
  name: string;
  description: string;
  required: boolean;
  status: "pending" | "submitted" | "approved" | "rejected";
  submittedDate?: string;
  notes?: string;
}

const DocumentRequirements = () => {
  const [documents, setDocuments] = useState<DocumentRequirement[]>([
    {
      id: "DOC-001",
      name: "Trade License",
      description: "Valid trade license for energy trading",
      required: true,
      status: "pending",
    },
    {
      id: "DOC-002",
      name: "Bank Guarantee",
      description: "Bank guarantee document for trading security",
      required: true,
      status: "submitted",
      submittedDate: "2024-03-10",
    },
    {
      id: "DOC-003",
      name: "KYC Documents",
      description: "Know Your Customer documentation",
      required: true,
      status: "approved",
      submittedDate: "2024-03-05",
    },
    {
      id: "DOC-004",
      name: "NOC from State Authority",
      description: "No Objection Certificate from state electricity board",
      required: false,
      status: "pending",
    },
  ]);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileUpload = (documentId: string) => {
    if (!selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }

    setDocuments(docs =>
      docs.map(doc =>
        doc.id === documentId
          ? {
              ...doc,
              status: "submitted",
              submittedDate: new Date().toISOString().split('T')[0],
            }
          : doc
      )
    );

    toast({
      title: "Document submitted",
      description: `${selectedFile.name} has been submitted for review`,
    });
    setSelectedFile(null);
  };

  const getStatusColor = (status: DocumentRequirement["status"]) => {
    switch (status) {
      case "approved":
        return "bg-success/10 text-success hover:bg-success/20";
      case "rejected":
        return "bg-destructive/10 text-destructive hover:bg-destructive/20";
      case "submitted":
        return "bg-warning/10 text-warning hover:bg-warning/20";
      case "pending":
        return "bg-muted/10 text-muted-foreground hover:bg-muted/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Document Requirements</h1>
        <p className="text-muted-foreground mt-1">
          Upload required documents for trading authorization
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Required Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Document Name</TableHead>
                  <TableHead className="font-semibold">Description</TableHead>
                  <TableHead className="font-semibold">Requirement</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Submitted Date</TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc) => (
                  <TableRow key={doc.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        {doc.name}
                        {doc.required && (
                          <span className="text-xs text-destructive">*</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {doc.description}
                    </TableCell>
                    <TableCell>
                      <Badge variant={doc.required ? "destructive" : "outline"}>
                        {doc.required ? "Required" : "Optional"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(doc.status)}>
                        {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {doc.submittedDate || "Not submitted"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {doc.status === "pending" && (
                          <>
                            <Input
                              type="file"
                              className="w-32"
                              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                            />
                            <Button
                              size="sm"
                              onClick={() => handleFileUpload(doc.id)}
                            >
                              <Upload className="w-4 h-4 mr-1" />
                              Upload
                            </Button>
                          </>
                        )}
                        {doc.status === "submitted" && (
                          <Button size="sm" variant="outline" disabled>
                            Under Review
                          </Button>
                        )}
                        {doc.status === "approved" && (
                          <Button size="sm" variant="outline" className="text-success">
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approved
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-warning">
              {documents.filter(d => d.status === "pending" && d.required).length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Submitted</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-accent">
              {documents.filter(d => d.status === "submitted").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-success">
              {documents.filter(d => d.status === "approved").length}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DocumentRequirements;