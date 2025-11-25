// components/OrderSubmissionDialog.tsx
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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
  deliveryDate: z.date({
    required_error: "Delivery date is required",
  }),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  clientRemarks: z.string().optional(),
}).refine((data) => {
  const startIndex = timeSlots.indexOf(data.startTime);
  const endIndex = timeSlots.indexOf(data.endTime);
  return endIndex > startIndex;
}, {
  message: "End time must be after start time",
  path: ["endTime"],
});

type OrderFormValues = z.infer<typeof orderFormSchema>;

interface OrderSubmissionDialogProps {
  children: React.ReactNode;
  onSubmit?: (values: OrderFormValues) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialData?: Partial<OrderFormValues> & { deliveryDate?: Date };
  isModify?: boolean;
  orderId?: string;
}

const OrderSubmissionDialog = ({ 
  children, 
  onSubmit, 
  open,
  onOpenChange,
  initialData,
  isModify = false,
  orderId 
}: OrderSubmissionDialogProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  
  const isControlled = open !== undefined && onOpenChange !== undefined;
  const dialogOpen = isControlled ? open : internalOpen;
  const setDialogOpen = isControlled ? onOpenChange : setInternalOpen;

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      exchange: "IEX",
      orderType: "BUY",
      type: "Single",
      market: "DAM",
      quantity: "",
      price: "",
      startTime: "00:00",
      endTime: "01:00",
      clientRemarks: "",
      ...initialData,
    },
  });

  // Reset form when dialog opens/closes or initialData changes
  useEffect(() => {
    if (dialogOpen && initialData) {
      form.reset({
        exchange: initialData.exchange || "IEX",
        orderType: initialData.orderType || "BUY",
        type: initialData.type || "Single",
        market: initialData.market || "DAM",
        quantity: initialData.quantity || "",
        price: initialData.price || "",
        deliveryDate: initialData.deliveryDate || new Date(),
        startTime: initialData.startTime || "00:00",
        endTime: initialData.endTime || "01:00",
        clientRemarks: initialData.clientRemarks || "",
      });
    } else if (!dialogOpen) {
      form.reset({
        exchange: "IEX",
        orderType: "BUY",
        type: "Single",
        market: "DAM",
        quantity: "",
        price: "",
        deliveryDate: new Date(),
        startTime: "00:00",
        endTime: "01:00",
        clientRemarks: "",
      });
    }
  }, [dialogOpen, initialData, form]);

  const handleSubmit = (values: OrderFormValues) => {
    if (isModify) {
      toast.success("Order modified successfully", {
        description: `${orderId} has been updated`,
      });
    } else {
      const newOrderId = `ORD-${Date.now()}`;
      toast.success("Order created successfully", {
        description: `${newOrderId} - ${values.orderType} order for ${values.quantity} MW at ₹${values.price}/kWh`,
      });
    }

    if (onSubmit) {
      onSubmit(values);
    }

    if (!isModify) {
      form.reset();
    }
    setDialogOpen(false);
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isModify ? `Modify Order ${orderId}` : 'Create New Order'}
          </DialogTitle>
          <DialogDescription>
            {isModify 
              ? 'Update the details for your energy trading order. All fields are required.'
              : 'Enter the details for your energy trading order. All fields are required.'
            }
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-2 gap-4">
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity (MW)</FormLabel>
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
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (₹/kWh)</FormLabel>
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
            </div>
            <DialogHeader>
              <DialogTitle>
                Power requirement
              </DialogTitle>
            </DialogHeader>
            <FormField
              control={form.control}
              name="deliveryDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Delivery Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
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
                        onSelect={field.onChange}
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Time</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select start time" />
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
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Time</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select end time" />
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
            </div>

            <FormField
              control={form.control}
              name="clientRemarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Remarks (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Any special instructions or remarks"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {isModify ? 'Update Order' : 'Create Order'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default OrderSubmissionDialog;