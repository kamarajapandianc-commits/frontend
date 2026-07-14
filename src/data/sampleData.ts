// Haversine formula to calculate distance between two coordinates in meters
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const earthRadius = 6371000; // Meters

  const toRadians = (value: number) => (value * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadius * c * 10) / 10; // Round to 1 decimal place
};

export interface Property {
  id: string;
  propertyNumber: string;
  ownerName: string;
  ownerPhone: string;
  doorNumber: string;
  wardNumber: string;
  street: string;
  village: string;
  district: string;
  latitude: number;
  longitude: number;
  propertyType: 'Residential' | 'Commercial' | 'Industrial' | 'Agricultural';
  imageUrl: string;
  verificationStatus: 'Verified' | 'Pending' | 'Unverified';
  lastVisitDate: string;
}

export interface Bill {
  id: string;
  propertyId: string;
  billType: 'Water Tax' | 'Property Tax' | 'Professional Tax' | 'Drainage Tax' | 'Solid Waste' | 'Street Light';
  financialYear: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: 'Paid' | 'Partially Paid' | 'Unpaid';
}

export interface Payment {
  id: string;
  propertyId: string;
  billId: string;
  billType: string;
  amount: number;
  paymentMode: 'Cash' | 'UPI' | 'Bank Transfer';
  receiptNumber: string;
  collectedBy: string;
  latitude: number;
  longitude: number;
  paymentDate: string;
}

export interface Visit {
  id: string;
  propertyId: string;
  officerId: string;
  officerName: string;
  visitImageUrl?: string;
  latitude: number;
  longitude: number;
  status: 'Available' | 'Locked' | 'Refused' | 'Notice Delivered' | 'Promise to Pay';
  remarks: string;
  visitedAt: string;
}

export interface Complaint {
  id: string;
  propertyId?: string;
  ownerName?: string;
  category: 'Water Supply' | 'Drainage Block' | 'Streetlight Failure' | 'Garbage Collection' | 'Road Damage' | 'Others';
  description: string;
  latitude?: number;
  longitude?: number;
  status: 'Pending' | 'In Progress' | 'Resolved';
  assignedOfficer: string;
  createdAt: string;
}

export interface Notice {
  id: string;
  propertyId: string;
  ownerName: string;
  noticeType: 'First Reminder' | 'Final Notice' | 'Water Disconnection Warning' | 'Tax Assessment Notice';
  dueDate: string;
  amountDue: number;
  deliveredStatus: 'Delivered' | 'Locked - Not Delivered' | 'Refused by Owner';
  deliveredAt?: string;
}

// Center of Peraiyur: 9.735821, 77.789240
export const initialProperties: Property[] = [
  {
    id: 'prop-1',
    propertyNumber: 'TP-W03-00125',
    ownerName: 'Kamaraj Pandian',
    ownerPhone: '9845621470',
    doorNumber: '12/45',
    wardNumber: '03',
    street: 'Main Road',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~6 meters away
    latitude: 9.735821 + 0.00004,
    longitude: 77.789240 + 0.00003,
    propertyType: 'Residential',
    imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-10',
  },
  {
    id: 'prop-2',
    propertyNumber: 'TP-W03-00126',
    ownerName: 'Muthu Krishnan',
    ownerPhone: '9876543210',
    doorNumber: '12/46',
    wardNumber: '03',
    street: 'Main Road',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~18 meters away
    latitude: 9.735821 - 0.00012,
    longitude: 77.789240 + 0.00010,
    propertyType: 'Residential',
    imageUrl: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-12',
  },
  {
    id: 'prop-3',
    propertyNumber: 'TP-W03-00127',
    ownerName: 'K. S. Pandian',
    ownerPhone: '8765432109',
    doorNumber: '15/A',
    wardNumber: '03',
    street: 'Sannasi Street',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~34 meters away
    latitude: 9.735821 + 0.00025,
    longitude: 77.789240 - 0.00020,
    propertyType: 'Commercial',
    imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-08',
  },
  {
    id: 'prop-4',
    propertyNumber: 'TP-W03-00128',
    ownerName: 'Meenakshi Sundaram',
    ownerPhone: '7654321098',
    doorNumber: '18/4',
    wardNumber: '03',
    street: 'Sannasi Street',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~95 meters away
    latitude: 9.735821 - 0.00075,
    longitude: 77.789240 - 0.00045,
    propertyType: 'Residential',
    imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=400',
    verificationStatus: 'Pending',
    lastVisitDate: '2026-06-25',
  },
  {
    id: 'prop-5',
    propertyNumber: 'TP-W03-00129',
    ownerName: 'Senthamil Selvan',
    ownerPhone: '9443214578',
    doorNumber: '25/12',
    wardNumber: '03',
    street: 'Bazaar Street',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~210 meters away
    latitude: 9.735821 + 0.00150,
    longitude: 77.789240 + 0.00130,
    propertyType: 'Commercial',
    imageUrl: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-02',
  },
  {
    id: 'prop-6',
    propertyNumber: 'TP-W04-00210',
    ownerName: 'Anjali Devi',
    ownerPhone: '9988776655',
    doorNumber: '4/88',
    wardNumber: '04',
    street: 'Pillayar Kovil Street',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~480 meters away
    latitude: 9.735821 - 0.00350,
    longitude: 77.789240 - 0.00280,
    propertyType: 'Residential',
    imageUrl: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?q=80&w=400',
    verificationStatus: 'Unverified',
    lastVisitDate: '2026-05-18',
  },
  {
    id: 'prop-7',
    propertyNumber: 'TP-W04-00211',
    ownerName: 'Ramanathan Chettiar',
    ownerPhone: '9842105478',
    doorNumber: '10/5',
    wardNumber: '04',
    street: 'Bazaar Street',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~720 meters away
    latitude: 9.735821 + 0.00510,
    longitude: 77.789240 - 0.00420,
    propertyType: 'Industrial',
    imageUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-05',
  },
  {
    id: 'prop-8',
    propertyNumber: 'TP-W04-00212',
    ownerName: 'Selvi Karuppiah',
    ownerPhone: '9486251478',
    doorNumber: '42/1',
    wardNumber: '04',
    street: 'Pillayar Kovil Street',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~1.2 km away
    latitude: 9.735821 - 0.00950,
    longitude: 77.789240 + 0.00750,
    propertyType: 'Residential',
    imageUrl: 'https://images.unsplash.com/photo-1598228723793-52759bba2457?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-09',
  },
  {
    id: 'prop-9',
    propertyNumber: 'TP-W05-00045',
    ownerName: 'Ganesan Murugan',
    ownerPhone: '7373562410',
    doorNumber: '9/11',
    wardNumber: '05',
    street: 'Railway Road',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~2.5 km away
    latitude: 9.735821 + 0.01850,
    longitude: 77.789240 - 0.01520,
    propertyType: 'Agricultural',
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=400',
    verificationStatus: 'Unverified',
    lastVisitDate: '2026-04-15',
  },
  {
    id: 'prop-10',
    propertyNumber: 'TP-W05-00046',
    ownerName: 'Dr. Ramesh Kumar',
    ownerPhone: '9443562145',
    doorNumber: '100/3',
    wardNumber: '05',
    street: 'Hospital Road',
    village: 'Peraiyur',
    district: 'Madurai',
    // ~3.2 km away
    latitude: 9.735821 - 0.02250,
    longitude: 77.789240 + 0.02100,
    propertyType: 'Commercial',
    imageUrl: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?q=80&w=400',
    verificationStatus: 'Verified',
    lastVisitDate: '2026-07-13',
  }
];

export const initialBills: Bill[] = [
  // prop-1 (Kamaraj) - Total Due: 3100
  { id: 'b-1', propertyId: 'prop-1', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 1200, paidAmount: 600, pendingAmount: 600, dueDate: '2026-07-31', status: 'Partially Paid' },
  { id: 'b-2', propertyId: 'prop-1', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 2500, paidAmount: 0, pendingAmount: 2500, dueDate: '2026-07-31', status: 'Unpaid' },
  
  // prop-2 (Muthu) - Total Due: 1000
  { id: 'b-3', propertyId: 'prop-2', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 1200, paidAmount: 1200, pendingAmount: 0, dueDate: '2026-07-31', status: 'Paid' },
  { id: 'b-4', propertyId: 'prop-2', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 2000, paidAmount: 1000, pendingAmount: 1000, dueDate: '2026-07-31', status: 'Partially Paid' },
  
  // prop-3 (K.S. Pandian) - Total Due: 7800 (Commercial rates)
  { id: 'b-5', propertyId: 'prop-3', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 6000, paidAmount: 0, pendingAmount: 6000, dueDate: '2026-07-31', status: 'Unpaid' },
  { id: 'b-6', propertyId: 'prop-3', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 2400, paidAmount: 1200, pendingAmount: 1200, dueDate: '2026-07-31', status: 'Partially Paid' },
  { id: 'b-7', propertyId: 'prop-3', billType: 'Solid Waste', financialYear: '2026-2027', totalAmount: 600, paidAmount: 0, pendingAmount: 600, dueDate: '2026-07-31', status: 'Unpaid' },
  
  // prop-4 (Meenakshi) - Total Due: 4100
  { id: 'b-8', propertyId: 'prop-4', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 2300, paidAmount: 0, pendingAmount: 2300, dueDate: '2026-07-31', status: 'Unpaid' },
  { id: 'b-9', propertyId: 'prop-4', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 1200, paidAmount: 0, pendingAmount: 1200, dueDate: '2026-07-31', status: 'Unpaid' },
  { id: 'b-10', propertyId: 'prop-4', billType: 'Drainage Tax', financialYear: '2026-2027', totalAmount: 600, paidAmount: 0, pendingAmount: 600, dueDate: '2026-07-31', status: 'Unpaid' },
  
  // prop-5 (Senthamil) - Total Due: 0 (Fully Paid)
  { id: 'b-11', propertyId: 'prop-5', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 4500, paidAmount: 4500, pendingAmount: 0, dueDate: '2026-07-31', status: 'Paid' },
  { id: 'b-12', propertyId: 'prop-5', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 2000, paidAmount: 2000, pendingAmount: 0, dueDate: '2026-07-31', status: 'Paid' },
  
  // prop-6 (Anjali) - Total Due: 1800
  { id: 'b-13', propertyId: 'prop-6', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 1800, paidAmount: 0, pendingAmount: 1800, dueDate: '2026-07-31', status: 'Unpaid' },
  
  // prop-7 (Ramanathan) - Total Due: 15400 (Industrial)
  { id: 'b-14', propertyId: 'prop-7', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 12000, paidAmount: 0, pendingAmount: 12000, dueDate: '2026-07-31', status: 'Unpaid' },
  { id: 'b-15', propertyId: 'prop-7', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 3400, paidAmount: 0, pendingAmount: 3400, dueDate: '2026-07-31', status: 'Unpaid' },
  
  // prop-8 (Selvi) - Total Due: 0 (Fully Paid)
  { id: 'b-16', propertyId: 'prop-8', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 1500, paidAmount: 1500, pendingAmount: 0, dueDate: '2026-07-31', status: 'Paid' },
  { id: 'b-17', propertyId: 'prop-8', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 1200, paidAmount: 1200, pendingAmount: 0, dueDate: '2026-07-31', status: 'Paid' },
  
  // prop-9 (Ganesan) - Total Due: 2800
  { id: 'b-18', propertyId: 'prop-9', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 2200, paidAmount: 0, pendingAmount: 2200, dueDate: '2026-07-31', status: 'Unpaid' },
  { id: 'b-19', propertyId: 'prop-9', billType: 'Street Light', financialYear: '2026-2027', totalAmount: 600, paidAmount: 0, pendingAmount: 600, dueDate: '2026-07-31', status: 'Unpaid' },
  
  // prop-10 (Dr. Ramesh) - Total Due: 9500
  { id: 'b-20', propertyId: 'prop-10', billType: 'Property Tax', financialYear: '2026-2027', totalAmount: 8000, paidAmount: 0, pendingAmount: 8000, dueDate: '2026-07-31', status: 'Unpaid' },
  { id: 'b-21', propertyId: 'prop-10', billType: 'Water Tax', financialYear: '2026-2027', totalAmount: 1500, paidAmount: 0, pendingAmount: 1500, dueDate: '2026-07-31', status: 'Unpaid' }
];

export const initialPayments: Payment[] = [
  {
    id: 'pay-1',
    propertyId: 'prop-1',
    billId: 'b-1',
    billType: 'Water Tax',
    amount: 600,
    paymentMode: 'UPI',
    receiptNumber: 'RCP-2026-000125',
    collectedBy: 'off-1',
    latitude: 9.735825,
    longitude: 77.789245,
    paymentDate: '2026-07-10 10:30:15',
  },
  {
    id: 'pay-2',
    propertyId: 'prop-2',
    billId: 'b-3',
    billType: 'Water Tax',
    amount: 1200,
    paymentMode: 'Cash',
    receiptNumber: 'RCP-2026-000126',
    collectedBy: 'off-1',
    latitude: 9.735780,
    longitude: 77.789300,
    paymentDate: '2026-07-12 14:15:22',
  },
  {
    id: 'pay-3',
    propertyId: 'prop-2',
    billId: 'b-4',
    billType: 'Property Tax',
    amount: 1000,
    paymentMode: 'UPI',
    receiptNumber: 'RCP-2026-000127',
    collectedBy: 'off-1',
    latitude: 9.735790,
    longitude: 77.789290,
    paymentDate: '2026-07-12 14:18:05',
  }
];

export const initialVisits: Visit[] = [
  {
    id: 'v-1',
    propertyId: 'prop-1',
    officerId: 'off-1',
    officerName: 'Kumar Swamy',
    visitImageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
    latitude: 9.735825,
    longitude: 77.789245,
    status: 'Notice Delivered',
    remarks: 'Owner promised to pay the property tax by end of the month. Water tax partial payment collected.',
    visitedAt: '2026-07-10 10:35:00',
  },
  {
    id: 'v-2',
    propertyId: 'prop-2',
    officerId: 'off-1',
    officerName: 'Kumar Swamy',
    visitImageUrl: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=400',
    latitude: 9.735780,
    longitude: 77.789300,
    status: 'Promise to Pay',
    remarks: 'Collected partial payment. Owner will pay the remaining 1000 next week.',
    visitedAt: '2026-07-12 14:20:00',
  }
];

export const initialComplaints: Complaint[] = [
  {
    id: 'c-1',
    propertyId: 'prop-1',
    ownerName: 'Kamaraj Pandian',
    category: 'Water Supply',
    description: 'Low pressure water supply in the main pipe connection since 3 days.',
    latitude: 9.73586,
    longitude: 77.78927,
    status: 'In Progress',
    assignedOfficer: 'Officer Ramesh',
    createdAt: '2026-07-11 09:00:00',
  },
  {
    id: 'c-2',
    propertyId: 'prop-4',
    ownerName: 'Meenakshi Sundaram',
    category: 'Streetlight Failure',
    description: 'Street light in front of door 18/4 is not working, causing darkness at night.',
    latitude: 9.73507,
    longitude: 77.78879,
    status: 'Pending',
    assignedOfficer: 'Officer Swamy',
    createdAt: '2026-07-13 18:30:00',
  }
];

export const initialNotices: Notice[] = [
  {
    id: 'n-1',
    propertyId: 'prop-1',
    ownerName: 'Kamaraj Pandian',
    noticeType: 'First Reminder',
    dueDate: '2026-07-31',
    amountDue: 3100,
    deliveredStatus: 'Delivered',
    deliveredAt: '2026-07-10 10:35:00',
  },
  {
    id: 'n-2',
    propertyId: 'prop-3',
    ownerName: 'K. S. Pandian',
    noticeType: 'Water Disconnection Warning',
    dueDate: '2026-07-20',
    amountDue: 7800,
    deliveredStatus: 'Delivered',
    deliveredAt: '2026-07-08 11:20:00',
  }
];

export const mockOfficers = [
  { id: 'off-1', name: 'Kumar Swamy', email: 'officer@panchayat.in', password: 'password', role: 'field_officer', ward: '03', panchayat: 'Peraiyur Town Panchayat' },
  { id: 'off-2', name: 'Admin Officer', email: 'admin@panchayat.in', password: 'admin', role: 'admin', ward: 'All', panchayat: 'Peraiyur Town Panchayat' }
];

export const TAMIL_TRANSLATIONS: Record<string, string> = {
  // Common
  'Town Panchayat': 'பேரூராட்சி',
  'Geo-Tagged Property Tracking': 'புவிசார் சொத்து கண்காணிப்பு',
  'Dashboard': 'முகப்பு',
  'Nearby': 'அருகில் உள்ளவை',
  'Camera': 'கேமரா',
  'Map': 'வரைபடம்',
  'Profile': 'சுயவிவரம்',
  'Login': 'உள்நுழையவும்',
  'Logout': 'வெளியேறு',
  'Panchayat': 'பஞ்சாயத்து',
  
  // Dashboard & actions
  'Total Houses': 'மொத்த வீடுகள்',
  'Fully Paid': 'முழுவதும் செலுத்தப்பட்டது',
  'Pending Payments': 'நிலுவைத் தொகை',
  'Today Collection': 'இன்றைய வசூல்',
  'Monthly Collection': 'மாதாந்திர வசூல்',
  'Visits Today': 'இன்றைய வருகைகள்',
  'Identify House': 'வீட்டைக் கண்டறிதல்',
  'Add New House': 'புதிய வீடு சேர்',
  'Nearby Houses': 'அருகில் உள்ள வீடுகள்',
  'Search': 'தேடுக',
  'Pending Bills': 'நிலுவை மசோதாக்கள்',
  'Visits': 'வருகை பதிவுகள்',
  'Complaints': 'புகார்கள்',
  'Notices': 'அறிவிப்புகள்',
  'Reports': 'அறிக்கைகள்',
  
  // Property Info
  'Property Details': 'சொத்து விவரங்கள்',
  'Owner': 'உரிமையாளர்',
  'Owner Name': 'உரிமையாளர் பெயர்',
  'Phone': 'தொலைபேசி எண்',
  'Door Number': 'கதவு எண்',
  'Ward Number': 'வார்டு எண்',
  'Street': 'தெரு',
  'Village': 'கிராமம்',
  'District': 'மாவட்டம்',
  'Property Type': 'சொத்து வகை',
  'Residential': 'குடியிருப்பு',
  'Commercial': 'வணிகம்',
  'Industrial': 'தொழில்துறை',
  'Agricultural': 'விவசாயம்',
  'Verification Status': 'சரிபார்ப்பு நிலை',
  'Verified': 'சரிபார்க்கப்பட்டது',
  'Pending': 'நிலுவையில் உள்ளது',
  'Unverified': 'சரிபார்க்கப்படாதது',
  'Distance': 'தூர இடைவெளி',
  'Last Visit': 'கடைசி வருகை',
  
  // Bills
  'Water Tax': 'குடிநீர் வரி',
  'Property Tax': 'சொத்து வரி',
  'Professional Tax': 'தொழில் வரி',
  'Drainage Tax': 'கழிவுநீர் வரி',
  'Solid Waste': 'குப்பை வரி',
  'Street Light': 'தெருவிளக்கு வரி',
  'Total Due': 'மொத்த நிலுவை',
  'Paid': 'செலுத்தப்பட்டது',
  'Unpaid': 'செலுத்தப்படாதது',
  'Partially Paid': 'பகுதி செலுத்தப்பட்டது',
  'Due Date': 'கடைசி தேதி',
  'Collect Payment': 'பணம் வசூலித்தல்',
  
  // GPS Status
  'GPS Status': 'ஜி.பி.எஸ் நிலை',
  'Connected': 'இணைக்கப்பட்டுள்ளது',
  'Accuracy': 'துல்லியம்',
  'Latitude': 'அட்சரேகை',
  'Longitude': 'தீர்க்கரேகை',
  'Simulated Location': 'போலியான இருப்பிடம்',
  'Real GPS': 'உண்மை ஜி.பி.எஸ்',
  'Refresh GPS': 'ஜி.பி.எஸ் புதுப்பி',
};
