// pages/OrderCreation.tsx
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon, ArrowLeft, Save, FileText, Plus, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

// Generate 15-minute time slots
const generateTimeSlots = () => {
  const slots = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      slots.push(timeStr);
    }
  }
  slots.push("24:00");
  return slots;
};

const timeSlots = generateTimeSlots();

// Schema for individual trading detail row
const tradingDetailSchema = z.object({
  quantity: z.string()
    .min(1, "Quantity is required")
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: "Quantity must be a positive number",
    }),
  price: z.string()
    .min(1, "Price is required")
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: "Price must be a positive number",
    }),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
}).refine((data) => {
  const startIndex = timeSlots.indexOf(data.startTime);
  const endIndex = timeSlots.indexOf(data.endTime);
  return endIndex > startIndex;
}, {
  message: "End time must be after start time",
  path: ["endTime"],
});

const orderFormSchema = z.object({
  exchange: z.string().min(1, "Exchange is required"),
  orderType: z.enum(["BUY", "SELL"], {
    required_error: "Please select order type",
  }),
  type: z.enum(["Single", "Block"], {
    required_error: "Please select a type",
  }),
  market: z.enum(["DAM", "RTM", "GDAM"], {
    required_error: "Please select market type",
  }),
  deliveryDate: z.date({
    required_error: "Delivery date is required",
  }),
  clientRemarks: z.string().optional(),
  tradingDetails: z.array(tradingDetailSchema).min(1, "At least one trading detail is required"),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;
type TradingDetail = z.infer<typeof tradingDetailSchema>;

const OrderCreation = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const isAdminUser = user?.role === 'superadmin' || user?.role === 'manager';

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      exchange: "IEX",
      orderType: "BUY",
      type: "Single",
      market: "DAM",
      deliveryDate: new Date(),
      clientRemarks: "",
      tradingDetails: [
        {
          quantity: "",
          price: "",
          startTime: "00:00",
          endTime: "01:00",
        }
      ],
    },
  });

  const tradingDetails = form.watch("tradingDetails");

  const addTradingDetail = () => {
    const currentDetails = form.getValues("tradingDetails");
    form.setValue("tradingDetails", [
      ...currentDetails,
      {
        quantity: "",
        price: "",
        startTime: "00:00",
        endTime: "01:00",
      }
    ]);
  };

  const removeTradingDetail = (index: number) => {
    if (tradingDetails.length > 1) {
      const currentDetails = form.getValues("tradingDetails");
      const newDetails = currentDetails.filter((_, i) => i !== index);
      form.setValue("tradingDetails", newDetails);
    } else {
      toast.error("Cannot remove", {
        description: "At least one trading detail is required",
      });
    }
  };

  const handleSubmit = async (values: OrderFormValues) => {
    setIsSubmitting(true);

    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create orders for each trading detail
      const orders = values.tradingDetails.map((detail, index) => ({
        id: `ORD-${Date.now()}-${index + 1}`,
        clientId: user?.clientId || 'SUPERADMIN',
        clientName: isAdminUser ? (user?.role === 'superadmin' ? 'Super Admin' : 'Manager') : `Client ${user?.clientId}`,
        exchange: values.exchange,
        orderType: values.orderType,
        type: values.type,
        market: values.market,
        quantity: parseFloat(detail.quantity),
        price: parseFloat(detail.price),
        deliveryDate: values.deliveryDate.toISOString().split('T')[0],
        timeSlot: `${detail.startTime} - ${detail.endTime}`,
        submittedAt: new Date().toISOString(),
        clientRemarks: values.clientRemarks || '',
        status: "approved" as const,
        approvedAt: new Date().toISOString(),
        approvedBy: user?.username || 'system',
        iexReference: `IEX-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`
      }));

      // Save to localStorage (in real app, this would be API call)
      const existingOrders = JSON.parse(localStorage.getItem('energy_trading_approved_orders') || '[]');
      localStorage.setItem('energy_trading_approved_orders', JSON.stringify([...orders, ...existingOrders]));

      toast.success("Orders Created Successfully", {
        description: `${orders.length} order(s) created and approved for ${values.deliveryDate.toDateString()}`,
      });

      // Navigate back to dashboard
      navigate('/dashboard');
    } catch (error) {
      toast.error("Failed to create orders", {
        description: "Please try again later",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateTotalQuantity = () => {
    return tradingDetails.reduce((total, detail) => {
      return total + (parseFloat(detail.quantity) || 0);
    }, 0);
  };

  const calculateTotalValue = () => {
    return tradingDetails.reduce((total, detail) => {
      const quantity = parseFloat(detail.quantity) || 0;
      const price = parseFloat(detail.price) || 0;
      return total + (quantity * price);
    }, 0);
  };

  return (
    <div className="container mx-auto py-6 space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Create New Order</h1>
          <p className="text-muted-foreground mt-1">
            Enter the details for your energy trading order
          </p>
        </div>
      </div>

      {/* Order Form - Full Width */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Place Orders
          </CardTitle>
          <CardDescription>
            Fill in all required fields to create your energy trading order. All fields are required unless marked optional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              {/* Basic Information Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Oder Criteria</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="exchange"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Exchange</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="IEX" disabled className="bg-muted" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="orderType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Order Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select order type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="BUY">BUY</SelectItem>
                            <SelectItem value="SELL">SELL</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Single">Single</SelectItem>
                            <SelectItem value="Block">Block</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="market"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Market</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select market" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="DAM">DAM (Day Ahead Market)</SelectItem>
                            <SelectItem value="RTM">RTM (Real Time Market)</SelectItem>
                            <SelectItem value="GDAM">GDAM (Green Day Ahead Market)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Delivery Date moved to Basic Information */}
                <FormField
                  control={form.control}
                  name="deliveryDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Delivery Date</FormLabel>
                      <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full md:w-1/2 pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick delivery date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={(date) => {
                              field.onChange(date);
                              setCalendarOpen(false);
                            }}
                            disabled={(date) => date < new Date()}
                            initialFocus
                            className="pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Trading Details Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Order Details</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addTradingDetail}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Time Slot
                  </Button>
                </div>

                {tradingDetails.map((_, index) => (
                  <div key={index} className="p-4 border rounded-lg space-y-4 bg-muted/30">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Time Slot {index + 1}</h4>
                      {tradingDetails.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeTradingDetail(index)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                      <FormField
                        control={form.control}
                        name={`tradingDetails.${index}.quantity`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantum (MW)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Enter quantity"
                                step="0.01"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`tradingDetails.${index}.price`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Price (₹/MWh)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Enter price"
                                step="0.01"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`tradingDetails.${index}.startTime`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Time</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Start time" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="max-h-[200px]">
                                {timeSlots.slice(0, -1).map((time) => (
                                  <SelectItem key={time} value={time}>
                                    {time}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name={`tradingDetails.${index}.endTime`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Time</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="End time" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="max-h-[200px]">
                                {timeSlots.map((time) => (
                                  <SelectItem key={time} value={time}>
                                    {time}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex items-end">
                        <div className="text-sm text-muted-foreground">
                          <div>Duration:</div>
                          <div className="font-medium">
                            {(() => {
                              const startIndex = timeSlots.indexOf(tradingDetails[index]?.startTime || "00:00");
                              const endIndex = timeSlots.indexOf(tradingDetails[index]?.endTime || "01:00");
                              const duration = (endIndex - startIndex) * 15;
                              return `${duration} mins`;
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/dashboard')}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating Order...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Create Order ({tradingDetails.length} time slot(s))
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrderCreation;