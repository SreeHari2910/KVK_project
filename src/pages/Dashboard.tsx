import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  Zap, 
  IndianRupeeIcon, 
  Activity, 
  Plus, 
  Users,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Edit,
  XCircle,
  Wallet,
  ArrowRight,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import OrderSubmissionDialog from "@/components/OrderSubmissionDialog";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

// Mock data for charts (these are static market data)
const priceData = [
  { time: "00:00", price: 3.2, volume: 120 },
  { time: "04:00", price: 2.8, volume: 85 },
  { time: "08:00", price: 4.1, volume: 195 },
  { time: "12:00", price: 5.2, volume: 245 },
  { time: "16:00", price: 6.1, volume: 280 },
  { time: "20:00", price: 4.8, volume: 210 },
  { time: "23:59", price: 3.5, volume: 150 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

interface PendingOrder {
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
  submittedAt: string;
  clientRemarks?: string;
  status: "pending" | "approved" | "rejected";
}

interface ApprovedOrder extends PendingOrder {
  approvedAt: string;
  approvedBy: string;
  iexReference?: string;
}

// LocalStorage keys
const PENDING_ORDERS_KEY = 'energy_trading_pending_orders';
const APPROVED_ORDERS_KEY = 'energy_trading_approved_orders';

// Chart types for pagination
type ChartType = 'buyVsSell' | 'marketDistribution' | 'orderTypeDistribution';

// Helper function to get market colors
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

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [approvedOrders, setApprovedOrders] = useState<ApprovedOrder[]>([]);
  const [isModifyDialogOpen, setIsModifyDialogOpen] = useState(false);
  const [orderToModify, setOrderToModify] = useState<PendingOrder | null>(null);
  const [activeChart, setActiveChart] = useState<ChartType>('buyVsSell');
  const [currentPage, setCurrentPage] = useState(1);
  const [ordersPerPage] = useState(5);

  // Check if user is superadmin or manager
  const isAdminUser = user?.role === 'superadmin' || user?.role === 'manager';

  // Mock balance data
  const [accountBalance] = useState({
    available: 1250000,
    allocated: 450000,
    total: 1700000
  });

  // Load orders from localStorage on component mount
  useEffect(() => {
    const savedPendingOrders = localStorage.getItem(PENDING_ORDERS_KEY);
    const savedApprovedOrders = localStorage.getItem(APPROVED_ORDERS_KEY);

    if (savedPendingOrders) {
      setPendingOrders(JSON.parse(savedPendingOrders));
    }
    if (savedApprovedOrders) {
      setApprovedOrders(JSON.parse(savedApprovedOrders));
    }
  }, []);

  // Save orders to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(pendingOrders));
  }, [pendingOrders]);

  useEffect(() => {
    localStorage.setItem(APPROVED_ORDERS_KEY, JSON.stringify(approvedOrders));
  }, [approvedOrders]);

  // For admin users: show only their pending orders
  // For superadmin/manager: show only approved orders (not pending ones)
  const filteredPendingOrders = isAdminUser 
    ? [] 
    : pendingOrders.filter(order => order.clientId === user?.clientId);

  const filteredApprovedOrders = isAdminUser 
    ? approvedOrders 
    : approvedOrders.filter(order => order.clientId === user?.clientId);

  // Pagination logic
  const indexOfLastOrder = currentPage * ordersPerPage;
  const indexOfFirstOrder = indexOfLastOrder - ordersPerPage;
  const currentOrders = filteredApprovedOrders.slice(indexOfFirstOrder, indexOfLastOrder);
  const totalPages = Math.ceil(filteredApprovedOrders.length / ordersPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // Helper function to get user-specific volume data
  const getUserVolumeData = () => {
    if (isAdminUser) {
      // For superadmin/manager, group by date across all clients
      const ordersByDate = approvedOrders.reduce((acc: any, order: any) => {
        const date = order.deliveryDate;
        if (!acc[date]) {
          acc[date] = 0;
        }
        acc[date] += order.quantity;
        return acc;
      }, {});

      return Object.entries(ordersByDate)
        .map(([date, volume]) => ({ date, volume }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-7); // Last 7 days
    } else {
      // For admin, only their orders
      const userOrders = approvedOrders.filter((order: any) => order.clientId === user?.clientId);
      const ordersByDate = userOrders.reduce((acc: any, order: any) => {
        const date = order.deliveryDate;
        if (!acc[date]) {
          acc[date] = 0;
        }
        acc[date] += order.quantity;
        return acc;
      }, {});

      return Object.entries(ordersByDate)
        .map(([date, volume]) => ({ date, volume }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-7); // Last 7 days
    }
  };

  // Helper functions for different chart types
  const getBuyVsSellData = () => {
    const orders = isAdminUser ? approvedOrders : approvedOrders.filter(order => order.clientId === user?.clientId);
    
    const buyVolume = orders
      .filter((order: any) => order.orderType === 'BUY')
      .reduce((sum: number, order: any) => sum + order.quantity, 0);
    
    const sellVolume = orders
      .filter((order: any) => order.orderType === 'SELL')
      .reduce((sum: number, order: any) => sum + order.quantity, 0);

    return [
      { name: 'Buy Orders', value: buyVolume, color: '#00C49F' },
      { name: 'Sell Orders', value: sellVolume, color: '#0088FE' }
    ].filter(item => item.value > 0);
  };

  const getMarketDistributionData = () => {
    const orders = isAdminUser ? approvedOrders : approvedOrders.filter(order => order.clientId === user?.clientId);
    
    const markets = ['DAM', 'RTM', 'GDAM'] as const;
    return markets.map(market => {
      const marketOrders = orders.filter((order: any) => order.market === market);
      const totalVolume = marketOrders.reduce((sum: number, order: any) => sum + order.quantity, 0);
      return {
        name: market,
        value: totalVolume,
        color: COLORS[markets.indexOf(market)]
      };
    }).filter(item => item.value > 0);
  };

  const getOrderTypeDistributionData = () => {
    const orders = isAdminUser ? approvedOrders : approvedOrders.filter(order => order.clientId === user?.clientId);
    
    const singleOrders = orders.filter((order: any) => order.type === 'Single');
    const blockOrders = orders.filter((order: any) => order.type === 'Block');
    
    const singleVolume = singleOrders.reduce((sum: number, order: any) => sum + order.quantity, 0);
    const blockVolume = blockOrders.reduce((sum: number, order: any) => sum + order.quantity, 0);

    return [
      { name: 'Single Orders', value: singleVolume, color: '#FF8042' },
      { name: 'Block Orders', value: blockVolume, color: '#FFBB28' }
    ].filter(item => item.value > 0);
  };

  // Get current chart data based on active chart type
  const getCurrentChartData = () => {
    switch (activeChart) {
      case 'buyVsSell':
        return getBuyVsSellData();
      case 'marketDistribution':
        return getMarketDistributionData();
      case 'orderTypeDistribution':
        return getOrderTypeDistributionData();
      default:
        return getBuyVsSellData();
    }
  };

  const getChartTitle = () => {
    switch (activeChart) {
      case 'buyVsSell':
        return 'Buy vs Sell Volume Distribution';
      case 'marketDistribution':
        return 'Market Type Distribution';
      case 'orderTypeDistribution':
        return 'Order Type Distribution';
      default:
        return 'Order Distribution';
    }
  };

  const getChartDescription = () => {
    switch (activeChart) {
      case 'buyVsSell':
        return 'Distribution of your buy vs sell order volumes';
      case 'marketDistribution':
        return 'Volume distribution across different market types';
      case 'orderTypeDistribution':
        return 'Distribution between single and block orders';
      default:
        return 'Order volume distribution';
    }
  };

  // Handle new order submission from OrderSubmissionDialog
  // const handleNewOrder = (orderData: any) => {
  //   const newOrder: PendingOrder = {
  //     id: `ORD-${Date.now()}`,
  //     clientId: user?.clientId || 'SUPERADMIN',
  //     clientName: isAdminUser ? (user?.role === 'superadmin' ? 'Super Admin' : 'Manager') : `Client ${user?.clientId}`,
  //     exchange: orderData.exchange,
  //     orderType: orderData.orderType,
  //     type: orderData.type,
  //     market: orderData.market,
  //     quantity: parseFloat(orderData.quantity),
  //     price: parseFloat(orderData.price),
  //     deliveryDate: orderData.deliveryDate.toISOString().split('T')[0],
  //     timeSlot: `${orderData.startTime} - ${orderData.endTime}`,
  //     submittedAt: new Date().toISOString(),
  //     clientRemarks: orderData.clientRemarks || '',
  //     status: "approved" // Auto-approve all orders
  //   };

  //   // Auto-approve and add to approved orders
  //   const approvedOrder: ApprovedOrder = {
  //     ...newOrder,
  //     approvedAt: new Date().toISOString(),
  //     approvedBy: user?.username || 'system',
  //     iexReference: `IEX-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`
  //   };

  //   setApprovedOrders(prev => [approvedOrder, ...prev]);
    
  //   toast.success("Order Created Successfully", {
  //     description: `Order ${newOrder.id} has been created and approved`,
  //   });
  // };

  // // Handle modify order
  // const handleModifyOrder = (orderData: any) => {
  //   if (orderToModify) {
  //     // Check if user has permission to modify this order
  //     const isClientOrder = orderToModify.clientId?.startsWith('CLIENT-');
  //     const canModify = user?.role === 'admin' || !isClientOrder;
      
  //     if (!canModify) {
  //       toast.error("Permission Denied", {
  //         description: "You can only modify your own orders",
  //       });
  //       return;
  //     }

  //     const updatedOrder: PendingOrder = {
  //       ...orderToModify,
  //       exchange: orderData.exchange,
  //       orderType: orderData.orderType,
  //       type: orderData.type,
  //       market: orderData.market,
  //       quantity: parseFloat(orderData.quantity),
  //       price: parseFloat(orderData.price),
  //       deliveryDate: orderData.deliveryDate.toISOString().split('T')[0],
  //       timeSlot: `${orderData.startTime} - ${orderData.endTime}`,
  //       clientRemarks: orderData.clientRemarks || ''
  //     };

  //     setPendingOrders(prev => prev.map(order => 
  //       order.id === orderToModify.id ? updatedOrder : order
  //     ));

  //     toast.success("Order Modified", {
  //       description: `Order ${orderToModify.id} has been updated`,
  //     });
      
  //     setOrderToModify(null);
  //     setIsModifyDialogOpen(false);
  //   }
  // };

  // Open modify dialog
  const openModifyDialog = (order: PendingOrder | ApprovedOrder) => {
    setOrderToModify(order);
    setIsModifyDialogOpen(true);
  };

  // Handle reject order
  const handleRejectOrder = (orderId: string, orderType: 'pending' | 'approved') => {
    const order = orderType === 'pending' 
      ? pendingOrders.find(o => o.id === orderId)
      : approvedOrders.find(o => o.id === orderId);
    
    if (!order) return;

    // Check if user has permission to reject this order
    const isClientOrder = order.clientId?.startsWith('CLIENT-');
    const canReject = user?.role === 'admin' || !isClientOrder;
    
    if (!canReject) {
      toast.error("Permission Denied", {
        description: "You can only reject your own orders",
      });
      return;
    }

    if (orderType === 'pending') {
      setPendingOrders(prev => prev.filter(o => o.id !== orderId));
    } else {
      setApprovedOrders(prev => prev.filter(o => o.id !== orderId));
    }
    
    toast.success("Order Rejected", {
      description: `Order ${orderId} has been rejected and removed`,
    });
  };

  // Statistics data - calculated from actual orders
  const totalVolume = filteredApprovedOrders.reduce((sum, order) => sum + order.quantity, 0);
  const totalValue = filteredApprovedOrders.reduce((sum, order) => sum + (order.quantity * order.price), 0);
  const averagePrice = filteredApprovedOrders.length > 0 && totalVolume > 0
    ? totalValue / totalVolume 
    : 0;

  const stats = [
    {
      title: "Total Volume Traded",
      value: `${totalVolume} MWh`,
      change: "+0%",
      trend: "up",
      icon: Zap,
      color: "text-secondary",
    },
    {
      title: "Approved Orders",
      value: filteredApprovedOrders.length.toString(),
      change: "Active trades",
      trend: "up",
      icon: TrendingUp,
      color: "text-accent",
    },
    {
      title: "Average Price",
      value: averagePrice > 0 ? `₹${averagePrice.toFixed(2)}/kWh` : "₹0.00/kWh",
      change: "Weighted average",
      trend: "neutral",
      icon: IndianRupeeIcon,
      color: "text-primary",
    },
    {
      title: isAdminUser ? "Active Clients" : "Account Balance",
      value: isAdminUser 
        ? [...new Set(approvedOrders.map(order => order.clientId))].length.toString()
        : `₹${(accountBalance.available / 1000).toFixed(0)}k`,
      change: isAdminUser ? "Trading clients" : `Total: ₹${(accountBalance.total / 100000).toFixed(1)}L`,
      trend: isAdminUser ? "up" : "neutral",
      icon: isAdminUser ? Users : Wallet,
      color: isAdminUser ? "text-success" : "text-warning",
    }
  ];

  // Calculate dashboard metrics
  const buyOrders = filteredApprovedOrders.filter(order => order.orderType === 'BUY').length;
  const sellOrders = filteredApprovedOrders.filter(order => order.orderType === 'SELL').length;

  // Performance data based on actual orders
  const performanceData = [
    { type: "Buy Orders", count: buyOrders, color: "hsl(var(--success))" },
    { type: "Sell Orders", count: sellOrders, color: "hsl(var(--secondary))" },
  ];

  // Chart pagination handlers
  const nextChart = () => {
    const charts: ChartType[] = ['buyVsSell', 'marketDistribution', 'orderTypeDistribution'];
    const currentIndex = charts.indexOf(activeChart);
    const nextIndex = (currentIndex + 1) % charts.length;
    setActiveChart(charts[nextIndex]);
  };

  const prevChart = () => {
    const charts: ChartType[] = ['buyVsSell', 'marketDistribution', 'orderTypeDistribution'];
    const currentIndex = charts.indexOf(activeChart);
    const prevIndex = (currentIndex - 1 + charts.length) % charts.length;
    setActiveChart(charts[prevIndex]);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {user?.role === 'superadmin' ? 'Dashboard' : 'My Dashboard'}
          </h1>
          <p className="text-muted-foreground mt-1">
            {user?.role === 'superadmin' 
              ? 'Monitor approved client orders and market performance' 
              : 'Manage your energy trading orders and track performance'
            }
          </p>
        </div>
        {/* <div className="flex gap-3">
          <OrderSubmissionDialog onSubmit={handleNewOrder}>
            <Button size="lg">
              <Plus className="w-4 h-4 mr-2" />
              {user?.role === 'superadmin' || user?.role === 'manager' ? 'Create Trade Order' : 'Create New Order'}
            </Button>
          </OrderSubmissionDialog>
        </div> */}
         <Button 
    size="lg" 
    onClick={() => navigate('/order-creation')}
  >
    <Plus className="w-4 h-4 mr-2" />
    {user?.role === 'superadmin' || user?.role === 'manager' ? 'Create Trade Order' : 'Create New Order'}
  </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={stat.title} className="hover:shadow-md transition-shadow duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-lg bg-${stat.color.replace('text-', '')}/10`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {stat.trend === 'up' && <ArrowUpRight className="w-4 h-4 text-success" />}
                {stat.trend === 'down' && <ArrowDownRight className="w-4 h-4 text-destructive" />}
                <p className="text-xs text-muted-foreground">{stat.change}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Section - For both superadmin and admin */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Price & Volume Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              {user?.role === 'superadmin' || user?.role === 'manager' ? 'Market Price & Volume Trends' : 'My Trading Volume Trend'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              {user?.role === 'superadmin' || user?.role === 'manager' ? (
                // Superadmin sees market trends
                <LineChart data={priceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis yAxisId="left" stroke="hsl(var(--primary))" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--secondary))" fontSize={12} />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="price"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    name="Price (₹/kWh)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="volume"
                    stroke="hsl(var(--secondary))"
                    strokeWidth={2}
                    name="Volume (MWh)"
                  />
                </LineChart>
              ) : (
                // Admin sees their order volume trend
                <BarChart data={getUserVolumeData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--primary))" fontSize={12} />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                  <Bar
                    dataKey="volume"
                    fill="hsl(var(--primary))"
                    name="Trading Volume (MW)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
            <div className="text-sm text-muted-foreground mt-2 text-center">
              {user?.role === 'superadmin' 
                ? 'Market-wide price and volume trends across all time slots'
                : 'Your trading volume trend over the last 7 delivery dates'
              }
            </div>
          </CardContent>
        </Card>

        {/* Order Distribution with Pagination */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{getChartTitle()}</CardTitle>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" onClick={prevChart}>
                  ←
                </Button>
                <Button variant="outline" size="sm" onClick={nextChart}>
                  →
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={getCurrentChartData()}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {getCurrentChartData().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} MW`, 'Volume']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="text-sm text-muted-foreground mt-2 text-center">
              {getChartDescription()}
            </div>
            <div className="flex justify-center gap-2 mt-3">
              {getCurrentChartData().map((item, index) => (
                <div key={index} className="flex items-center gap-1">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color || COLORS[index % COLORS.length] }}
                  />
                  <span className="text-xs text-muted-foreground">
                    {item.name}: {item.value} MW
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders Management with Pagination */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              {user?.role === 'superadmin' || user?.role === 'manager' ? 'All Trading Orders' : 'My Trading Orders'}
              <span className="text-sm font-normal text-muted-foreground ml-2">
                (Showing {currentOrders.length} of {filteredApprovedOrders.length} orders)
              </span>
            </CardTitle>
            <Button 
              variant="outline" 
              onClick={() => navigate('/orders')}
              className="flex items-center gap-2"
            >
              View All Orders
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {user?.role === 'superadmin' || user?.role === 'manager' ? (
            // Superadmin/Manager view - All orders with role-based actions
            <div className="space-y-4">
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Order ID</TableHead>
                      <TableHead className="font-semibold">Client</TableHead>
                      <TableHead className="font-semibold">Type</TableHead>
                      <TableHead className="font-semibold">Market</TableHead>
                      <TableHead className="font-semibold">Quantity (MW)</TableHead>
                      <TableHead className="font-semibold">Price (₹/kWh)</TableHead>
                      <TableHead className="font-semibold">Delivery Date</TableHead>
                      <TableHead className="font-semibold">Time Slot</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                          No trading orders yet. Create your first order to get started!
                        </TableCell>
                      </TableRow>
                    ) : (
                      currentOrders.map((order) => {
                        // Check if current user can modify/reject this order
                        const isClientOrder = order.clientId?.startsWith('CLIENT-');
                        const canModifyReject = !isClientOrder; // Only allow modify/reject for superadmin/manager created orders
                        
                        return (
                          <TableRow key={order.id} className="hover:bg-muted/30">
                            <TableCell className="font-medium">{order.id}</TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{order.clientName}</div>
                                <div className="text-xs text-muted-foreground">{order.clientId}</div>
                                {isClientOrder && (
                                  <Badge variant="outline" className="mt-1 text-xs">
                                    Client Order
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge variant={order.orderType === "BUY" ? "default" : "secondary"}>
                                  {order.orderType}
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  {order.type}
                                </Badge>
                              </div>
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
                            <TableCell>
                              <Badge className="bg-success/10 text-success hover:bg-success/20">
                                Active
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                {canModifyReject ? (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openModifyDialog(order)}
                                    >
                                      <Edit className="w-4 h-4 mr-1" />
                                      Modify
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleRejectOrder(order.id, 'approved')}
                                      className="text-destructive border-destructive hover:bg-destructive/10"
                                    >
                                      <XCircle className="w-4 h-4 mr-1" />
                                      Reject
                                    </Button>
                                  </>
                                ) : (
                                  <span className="text-xs text-muted-foreground">View Only</span>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Controls */}
              {filteredApprovedOrders.length > ordersPerPage && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Showing {indexOfFirstOrder + 1}-{Math.min(indexOfLastOrder, filteredApprovedOrders.length)} of {filteredApprovedOrders.length} orders
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={prevPage}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    
                    {/* Page Numbers */}
                    <div className="flex gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => paginate(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={nextPage}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Admin view - Their own orders with actions
            <div className="space-y-4">
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Order ID</TableHead>
                      <TableHead className="font-semibold">Type</TableHead>
                      <TableHead className="font-semibold">Market</TableHead>
                      <TableHead className="font-semibold">Quantity (MW)</TableHead>
                      <TableHead className="font-semibold">Price (₹/kWh)</TableHead>
                      <TableHead className="font-semibold">Delivery Date</TableHead>
                      <TableHead className="font-semibold">Time Slot</TableHead>
                      <TableHead className="font-semibold">Amount</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                          No trading orders yet. Create your first order to get started!
                        </TableCell>
                      </TableRow>
                    ) : (
                      currentOrders.map((order) => (
                        <TableRow key={order.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium">{order.id}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <Badge variant={order.orderType === "BUY" ? "default" : "secondary"}>
                                {order.orderType}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {order.type}
                              </Badge>
                            </div>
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
                          <TableCell className="font-semibold">
                            ₹{(order.quantity * order.price).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-success/10 text-success hover:bg-success/20">
                              Active
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openModifyDialog(order)}
                              >
                                <Edit className="w-4 h-4 mr-1" />
                                Modify
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRejectOrder(order.id, 'approved')}
                                className="text-destructive border-destructive hover:bg-destructive/10"
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Controls for Admin */}
              {filteredApprovedOrders.length > ordersPerPage && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Showing {indexOfFirstOrder + 1}-{Math.min(indexOfLastOrder, filteredApprovedOrders.length)} of {filteredApprovedOrders.length} orders
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={prevPage}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    
                    {/* Page Numbers */}
                    <div className="flex gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => paginate(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={nextPage}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      {filteredApprovedOrders.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Trading Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total Volume</span>
                  <span className="font-bold text-xl">{totalVolume} MWh</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total Value</span>
                  <span className="font-bold text-xl">₹{totalValue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Buy Orders</span>
                  <span className="font-bold text-xl text-success">{buyOrders}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Sell Orders</span>
                  <span className="font-bold text-xl text-secondary">{sellOrders}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Order Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="type" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip />
                  <Bar 
                    dataKey="count" 
                    fill="hsl(var(--primary))"
                    name="Number of Orders"
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modify Order Dialog */}
      {orderToModify && (
        <OrderSubmissionDialog
          open={isModifyDialogOpen}
          onOpenChange={setIsModifyDialogOpen}
          // onSubmit={handleModifyOrder}
          initialData={{
            exchange: orderToModify.exchange,
            orderType: orderToModify.orderType,
            type: orderToModify.type,
            market: orderToModify.market,
            quantity: orderToModify.quantity.toString(),
            price: orderToModify.price.toString(),
            deliveryDate: new Date(orderToModify.deliveryDate),
            startTime: orderToModify.timeSlot.split(' - ')[0],
            endTime: orderToModify.timeSlot.split(' - ')[1],
            clientRemarks: orderToModify.clientRemarks || ''
          }}
          isModify={true}
          orderId={orderToModify.id}
        >
          <div style={{ display: 'none' }}>Modify Order</div>
        </OrderSubmissionDialog>
      )}
    </div>
  );
};

export default Dashboard;