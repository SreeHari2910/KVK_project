import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Filter, X } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";

interface Order {
  id: string;
  clientId: string;
  clientName: string;
  exchange: string;
  orderType: "BUY" | "SELL";
  type: "Single" | "Block";
  market: "DAM" | "RTM" | "GDAM";
  quantity: number;
  price: number;
  deliveryDate: string;
  timeSlot: string;
  status: "approved";
  approvedAt: string;
  iexReference?: string;
}

interface Filters {
  search: string;
  orderType: string;
  market: string;
  orderFormat: string;
  dateRange: {
    from: string;
    to: string;
  };
  minQuantity: string;
  maxQuantity: string;
  minPrice: string;
  maxPrice: string;
}

const Orders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filters, setFilters] = useState<Filters>({
    search: '',
    orderType: 'all',
    market: 'all',
    orderFormat: 'all',
    dateRange: {
      from: '',
      to: ''
    },
    minQuantity: '',
    maxQuantity: '',
    minPrice: '',
    maxPrice: ''
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Check if user is superadmin or manager
  const isAdminUser = user?.role === 'superadmin' || user?.role === 'manager';

  // Load approved orders from localStorage
  useEffect(() => {
    const savedApprovedOrders = localStorage.getItem('energy_trading_approved_orders');
    if (savedApprovedOrders) {
      const approvedOrders = JSON.parse(savedApprovedOrders);
      setOrders(approvedOrders);
    }
  }, []);

  // Filter orders based on user role and applied filters
  const filteredOrders = orders.filter(order => {
    // Role-based filtering
    if (!isAdminUser && order.clientId !== user?.clientId) {
      return false;
    }

    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const matchesSearch = 
        order.id.toLowerCase().includes(searchTerm) ||
        order.clientName.toLowerCase().includes(searchTerm) ||
        order.clientId.toLowerCase().includes(searchTerm) ||
        order.deliveryDate.includes(searchTerm) ||
        order.timeSlot.toLowerCase().includes(searchTerm);
      
      if (!matchesSearch) return false;
    }

    // Order type filter
    if (filters.orderType !== 'all' && order.orderType !== filters.orderType) {
      return false;
    }

    // Market filter
    if (filters.market !== 'all' && order.market !== filters.market) {
      return false;
    }

    // Order format filter
    if (filters.orderFormat !== 'all' && order.type !== filters.orderFormat) {
      return false;
    }

    // Date range filter
    if (filters.dateRange.from && order.deliveryDate < filters.dateRange.from) {
      return false;
    }
    if (filters.dateRange.to && order.deliveryDate > filters.dateRange.to) {
      return false;
    }

    // Quantity range filter
    if (filters.minQuantity && order.quantity < parseFloat(filters.minQuantity)) {
      return false;
    }
    if (filters.maxQuantity && order.quantity > parseFloat(filters.maxQuantity)) {
      return false;
    }

    // Price range filter
    if (filters.minPrice && order.price < parseFloat(filters.minPrice)) {
      return false;
    }
    if (filters.maxPrice && order.price > parseFloat(filters.maxPrice)) {
      return false;
    }

    return true;
  });

  const getStatusColor = (status: Order["status"]) => {
    switch (status) {
      case "approved":
        return "bg-success/10 text-success hover:bg-success/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      return;
    }

    const headers = [
      "Order ID",
      "Client",
      "Exchange",
      "Order Type",
      "Type",
      "Market",
      "Quantity (MW)",
      "Price (₹/kWh)",
      "Delivery Date",
      "Time Slot",
      "Status",
      "Approved Date"
    ];

    const csvRows = filteredOrders.map(order => [
      order.id,
      order.clientName,
      order.exchange,
      order.orderType,
      order.type,
      order.market,
      order.quantity,
      order.price.toFixed(2),
      order.deliveryDate,
      order.timeSlot,
      order.status,
      order.approvedAt.split('T')[0]
    ]);

    const csvContent = [headers.join(','), ...csvRows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Trading_Orders_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      orderType: 'all',
      market: 'all',
      orderFormat: 'all',
      dateRange: {
        from: '',
        to: ''
      },
      minQuantity: '',
      maxQuantity: '',
      minPrice: '',
      maxPrice: ''
    });
  };

  const hasActiveFilters = () => {
    return (
      filters.search !== '' ||
      filters.orderType !== 'all' ||
      filters.market !== 'all' ||
      filters.orderFormat !== 'all' ||
      filters.dateRange.from !== '' ||
      filters.dateRange.to !== '' ||
      filters.minQuantity !== '' ||
      filters.maxQuantity !== '' ||
      filters.minPrice !== '' ||
      filters.maxPrice !== ''
    );
  };

  const getMarketColor = (market: string) => {
  switch (market) {
    case "DAM":
      return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700";
    case "RTM":
      return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-300 dark:border-green-700";
    case "GDAM":
      return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900 dark:text-purple-300 dark:border-purple-700";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600";
    }
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.search) count++;
    if (filters.orderType !== 'all') count++;
    if (filters.market !== 'all') count++;
    if (filters.orderFormat !== 'all') count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    if (filters.minQuantity || filters.maxQuantity) count++;
    if (filters.minPrice || filters.maxPrice) count++;
    return count;
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground mt-1">
            View and track your approved energy orders
          </p>
        </div>
        <div className="flex gap-3">
          {isAdminUser && (
          <Button onClick={handleExportCSV} disabled={filteredOrders.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
           )}
          {/* {isAdminUser && (
          <Button onClick={() => setIsUploadDialogOpen(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Upload Report
          </Button>
        )} */}
        </div>
      </div>

      {/* Filters Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Filters</CardTitle>
            <div className="flex items-center gap-2">
              {hasActiveFilters() && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-1" />
                  Clear Filters ({getActiveFilterCount()})
                </Button>
              )}
              <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    <Filter className="w-4 h-4 mr-2" />
                    Advanced Filters
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                  <div className="space-y-4">
                    <h4 className="font-medium">Advanced Filters</h4>
                    
                    {/* Date Range */}
                    <div className="space-y-2">
                      <Label htmlFor="dateFrom">Delivery Date Range</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          id="dateFrom"
                          type="date"
                          placeholder="From"
                          value={filters.dateRange.from}
                          onChange={(e) => setFilters(prev => ({
                            ...prev,
                            dateRange: { ...prev.dateRange, from: e.target.value }
                          }))}
                        />
                        <Input
                          type="date"
                          placeholder="To"
                          value={filters.dateRange.to}
                          onChange={(e) => setFilters(prev => ({
                            ...prev,
                            dateRange: { ...prev.dateRange, to: e.target.value }
                          }))}
                        />
                      </div>
                    </div>

                    {/* Quantity Range */}
                    <div className="space-y-2">
                      <Label htmlFor="minQuantity">Quantity Range (MW)</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          id="minQuantity"
                          type="number"
                          placeholder="Min"
                          value={filters.minQuantity}
                          onChange={(e) => setFilters(prev => ({
                            ...prev,
                            minQuantity: e.target.value
                          }))}
                        />
                        <Input
                          type="number"
                          placeholder="Max"
                          value={filters.maxQuantity}
                          onChange={(e) => setFilters(prev => ({
                            ...prev,
                            maxQuantity: e.target.value
                          }))}
                        />
                      </div>
                    </div>

                    {/* Price Range */}
                    <div className="space-y-2">
                      <Label htmlFor="minPrice">Price Range (₹/kWh)</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          id="minPrice"
                          type="number"
                          step="0.01"
                          placeholder="Min"
                          value={filters.minPrice}
                          onChange={(e) => setFilters(prev => ({
                            ...prev,
                            minPrice: e.target.value
                          }))}
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Max"
                          value={filters.maxPrice}
                          onChange={(e) => setFilters(prev => ({
                            ...prev,
                            maxPrice: e.target.value
                          }))}
                        />
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          
          {/* Quick Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
            {/* Search */}
            <div className="space-y-2">
              <Label htmlFor="search">Search</Label>
              <Input
                id="search"
                placeholder="Search orders..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  search: e.target.value
                }))}
              />
            </div>

            {/* Order Type */}
            <div className="space-y-2">
              <Label htmlFor="orderType">Order Type</Label>
              <Select
                value={filters.orderType}
                onValueChange={(value) => setFilters(prev => ({
                  ...prev,
                  orderType: value
                }))}
              >
                <SelectTrigger id="orderType">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="BUY">Buy</SelectItem>
                  <SelectItem value="SELL">Sell</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Market */}
            <div className="space-y-2">
              <Label htmlFor="market">Market</Label>
              <Select
                value={filters.market}
                onValueChange={(value) => setFilters(prev => ({
                  ...prev,
                  market: value
                }))}
              >
                <SelectTrigger id="market">
                  <SelectValue placeholder="All Markets" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Markets</SelectItem>
                  <SelectItem value="DAM">DAM</SelectItem>
                  <SelectItem value="RTM">RTM</SelectItem>
                  <SelectItem value="GDAM">GDAM</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Order Format */}
            <div className="space-y-2">
              <Label htmlFor="orderFormat">Order Format</Label>
              <Select
                value={filters.orderFormat}
                onValueChange={(value) => setFilters(prev => ({
                  ...prev,
                  orderFormat: value
                }))}
              >
                <SelectTrigger id="orderFormat">
                  <SelectValue placeholder="All Formats" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Formats</SelectItem>
                  <SelectItem value="Single">Single</SelectItem>
                  <SelectItem value="Block">Block</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Approved Orders Management 
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({filteredOrders.length} of {orders.filter(order => 
                isAdminUser || order.clientId === user?.clientId
              ).length} orders)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Order ID</TableHead>
                  {isAdminUser && <TableHead className="font-semibold">Client</TableHead>}
                  <TableHead className="font-semibold">Exchange</TableHead>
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
                {filteredOrders.length === 0 ? (
                  <TableRow>
                    <TableCell 
                      colSpan={isAdminUser ? 11 : 10} 
                      className="text-center py-8 text-muted-foreground"
                    >
                      {hasActiveFilters() 
                        ? 'No orders match your current filters. Try adjusting your filter criteria.'
                        : isAdminUser 
                          ? 'No approved orders from clients yet.' 
                          : 'No approved orders yet. Create your first order in Dashboard to see them here.'
                      }
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOrders.map((order) => (
                    <TableRow key={order.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium">{order.id}</TableCell>
                      {isAdminUser && (
                        <TableCell>
                          <div>
                            <div className="font-medium">{order.clientName}</div>
                            <div className="text-xs text-muted-foreground">{order.clientId}</div>
                          </div>
                        </TableCell>
                      )}
                      <TableCell>{order.exchange}</TableCell>
                      <TableCell>
                        <Badge variant={order.orderType === "BUY" ? "default" : "secondary"}>
                          {order.orderType}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{order.type}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getMarketColor(order.market)}>
                          {order.market}
                        </Badge>
                      </TableCell>
                      <TableCell>{order.quantity}</TableCell>
                      <TableCell>₹{order.price.toFixed(2)}</TableCell>
                      <TableCell>{order.deliveryDate}</TableCell>
                      <TableCell>{order.timeSlot}</TableCell>
                      {/* <TableCell>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </TableCell> */}
                      <TableCell>
                        <Badge className={getStatusColor(order.status)}>
                          active
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{filteredOrders.length}</p>
            <p className="text-xs text-muted-foreground">
              {hasActiveFilters() ? 'Filtered' : 'All'} orders
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Buy Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-success">
              {filteredOrders.filter((o) => o.orderType === "BUY").length}
            </p>
            <p className="text-xs text-muted-foreground">
              Purchase orders
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sell Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-accent">
              {filteredOrders.filter((o) => o.orderType === "SELL").length}
            </p>
            <p className="text-xs text-muted-foreground">
              Sale orders
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-secondary">
              {filteredOrders.reduce((sum, order) => sum + order.quantity, 0)} MW
            </p>
            <p className="text-xs text-muted-foreground">
              Filtered volume
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Orders;