import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  initialProperties,
  initialBills,
  initialPayments,
  initialVisits,
  initialComplaints,
  initialNotices,
  initialCollections,
  Property,
  Bill,
  Payment,
  Visit,
  Complaint,
  Notice,
  SolidWasteCollection,
  mockOfficers
} from '../data/sampleData';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const getApiUrl = () => {
  if (Platform.OS === 'web') {
    return 'http://localhost:5000';
  }
  
  // Auto-detect the computer's local IP address from Expo's dev server configuration
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    return `http://${ip}:5000`;
  }
  
  // Fallbacks
  return Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
};

const BASE_URL = getApiUrl();

interface AppContextType {
  isTamil: boolean;
  toggleLanguage: () => void;
  currentOfficer: any | null;
  loginOfficer: (email: string, pass: string) => Promise<boolean>;
  logoutOfficer: () => void;
  
  // Stateful database
  properties: Property[];
  bills: Bill[];
  payments: Payment[];
  visits: Visit[];
  complaints: Complaint[];
  notices: Notice[];
  collections: SolidWasteCollection[];
  
  // State modifiers
  addProperty: (property: Omit<Property, 'id' | 'propertyNumber'>) => void;
  payBill: (billId: string, amount: number, paymentMode: 'Cash' | 'UPI' | 'Bank Transfer') => void;
  addVisit: (visit: Omit<Visit, 'id' | 'visitedAt' | 'officerId' | 'officerName'>) => void;
  addComplaint: (complaint: Omit<Complaint, 'id' | 'createdAt' | 'status'>) => void;
  addNotice: (notice: Omit<Notice, 'id' | 'deliveredStatus'> & { deliveredStatus: Notice['deliveredStatus'] }) => void;
  addSolidWasteCollection: (collection: Omit<SolidWasteCollection, 'id' | 'collectedAt'> & { collectedDate?: string }) => void;
  fetchCollectionsByDate: (date: string) => Promise<SolidWasteCollection[]>;
  
  // GPS hook exposure
  locationHook: ReturnType<typeof useCurrentLocation>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isTamil, setIsTamil] = useState<boolean>(true); // Default to Tamil as requested
  const [currentOfficer, setCurrentOfficer] = useState<any | null>(null);
  
  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [bills, setBills] = useState<Bill[]>(initialBills);
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [visits, setVisits] = useState<Visit[]>(initialVisits);
  const [complaints, setComplaints] = useState<Complaint[]>(initialComplaints);
  const [notices, setNotices] = useState<Notice[]>(initialNotices);
  const [collections, setCollections] = useState<SolidWasteCollection[]>(initialCollections);
  
  const locationHook = useCurrentLocation();

  // Load persistence configurations and fetch backend database
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const propsRes = await fetch(`${BASE_URL}/api/properties`);
        if (propsRes.ok) {
          const propsData = await propsRes.json();
          // Map database property names to match frontend property keys if needed
          const mapped = propsData.map((p: any) => ({
            id: p.id,
            propertyNumber: p.property_number,
            doorNumber: p.door_number,
            ownerName: p.owner_name,
            ownerPhone: p.owner_phone,
            street: p.street,
            wardNumber: p.ward_number,
            latitude: p.latitude,
            longitude: p.longitude,
            propertyType: p.property_type,
            imageUrl: p.image_url,
            verificationStatus: p.verification_status,
            lastVisitDate: p.last_visit_date
          }));
          setProperties(mapped);
        }
        
        const colRes = await fetch(`${BASE_URL}/api/collections/today`);
        if (colRes.ok) {
          const colData = await colRes.json();
          const mappedCols = colData.map((c: any) => ({
            id: c.id,
            propertyId: c.propertyId,
            collectedAt: c.collectedAt,
            wasteGiven: c.wasteGiven,
            isSegregated: c.isSegregated,
            photoUri: c.photoUrl, // Map backend photoUrl to frontend photoUri
            smsSent: c.smsSent,
            ownerName: c.ownerName,
            doorNumber: c.doorNumber,
            street: c.street,
            wardNumber: c.wardNumber,
            ownerPhone: c.ownerPhone
          }));
          setCollections(mappedCols);
        }
      } catch (e) {
        console.warn('Backend API connection failed, using local mocked states:', (e as any).message);
      }
    };

    (async () => {
      try {
        const savedLang = await AsyncStorage.getItem('app_lang');
        if (savedLang) {
          setIsTamil(savedLang === 'tamil');
        } else {
          await AsyncStorage.setItem('app_lang', 'tamil');
        }
        
        const savedOfficer = await AsyncStorage.getItem('app_officer');
        if (savedOfficer) {
          setCurrentOfficer(JSON.parse(savedOfficer));
        }
      } catch (e) {
        console.error('Failed to load storage values', e);
      }
      
      // Fetch fresh data from backend
      fetchInitialData();
    })();
  }, []);

  const toggleLanguage = async () => {
    try {
      const nextLang = !isTamil;
      setIsTamil(nextLang);
      await AsyncStorage.setItem('app_lang', nextLang ? 'tamil' : 'english');
    } catch (e) {
      console.error(e);
    }
  };

  const loginOfficer = async (email: string, pass: string): Promise<boolean> => {
    try {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      });

      if (res.ok) {
        const officer = await res.json();
        setCurrentOfficer(officer);
        await AsyncStorage.setItem('app_officer', JSON.stringify(officer));
        return true;
      }
    } catch (e) {
      console.warn('API login failed, using local mock credentials:', (e as any).message);
    }

    // Fallback to local mocks if server is offline
    const matched = mockOfficers.find(
      o => o.email.toLowerCase() === email.toLowerCase() && o.password === pass
    );
    if (matched) {
      setCurrentOfficer(matched);
      await AsyncStorage.setItem('app_officer', JSON.stringify(matched));
      return true;
    }
    return false;
  };

  const logoutOfficer = async () => {
    setCurrentOfficer(null);
    await AsyncStorage.removeItem('app_officer');
  };

  // 1. Add Property
  const addProperty = async (newProp: Omit<Property, 'id' | 'propertyNumber'>) => {
    try {
      const res = await fetch(`${BASE_URL}/api/properties`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProp)
      });

      if (res.ok) {
        const createdProperty = await res.json();
        const mappedProperty: Property = {
          ...newProp,
          id: createdProperty.id,
          propertyNumber: createdProperty.property_number
        };
        setProperties(prev => [mappedProperty, ...prev]);
        
        // Also seed default mock taxes for the new property locally
        const newBills: Bill[] = [
          {
            id: `bill-${Date.now()}-1`,
            propertyId: createdProperty.id,
            billType: 'Property Tax',
            financialYear: '2026-2027',
            totalAmount: 2000,
            paidAmount: 0,
            pendingAmount: 2000,
            dueDate: '2026-07-31',
            status: 'Unpaid'
          },
          {
            id: `bill-${Date.now()}-2`,
            propertyId: createdProperty.id,
            billType: 'Water Tax',
            financialYear: '2026-2027',
            totalAmount: 1200,
            paidAmount: 0,
            pendingAmount: 1200,
            dueDate: '2026-07-31',
            status: 'Unpaid'
          }
        ];
        setBills(prev => [...newBills, ...prev]);
        return;
      }
    } catch (e) {
      console.warn('Post property to API failed, falling back to local storage:', (e as any).message);
    }

    const id = `prop-${Date.now()}`;
    setProperties(prev => {
      const ward = newProp.wardNumber;
      const countInWard = prev.filter(p => p.wardNumber === ward).length + 1;
      const formattedCount = String(countInWard).padStart(5, '0');
      const propertyNumber = `TP-W${ward}-${formattedCount}`;

      const createdProperty: Property = {
        ...newProp,
        id,
        propertyNumber,
      };

      const updated = [createdProperty, ...prev];
      AsyncStorage.setItem('app_properties', JSON.stringify(updated)).catch(err => console.error(err));
      return updated;
    });

    // Create default mock taxes for the local new property
    const newBills: Bill[] = [
      {
        id: `bill-${Date.now()}-1`,
        propertyId: id,
        billType: 'Property Tax',
        financialYear: '2026-2027',
        totalAmount: 2000,
        paidAmount: 0,
        pendingAmount: 2000,
        dueDate: '2026-07-31',
        status: 'Unpaid'
      },
      {
        id: `bill-${Date.now()}-2`,
        propertyId: id,
        billType: 'Water Tax',
        financialYear: '2026-2027',
        totalAmount: 1200,
        paidAmount: 0,
        pendingAmount: 1200,
        dueDate: '2026-07-31',
        status: 'Unpaid'
      }
    ];
    setBills(prev => [...newBills, ...prev]);
  };

  // 2. Pay Bill
  const payBill = (billId: string, amount: number, paymentMode: 'Cash' | 'UPI' | 'Bank Transfer') => {
    setBills(prev => prev.map(bill => {
      if (bill.id === billId) {
        const nextPaid = bill.paidAmount + amount;
        const nextPending = Math.max(0, bill.totalAmount - nextPaid);
        const status = nextPending === 0 ? 'Paid' : nextPaid > 0 ? 'Partially Paid' : 'Unpaid';
        
        // Add payment record
        const paymentRecord: Payment = {
          id: `pay-${Date.now()}`,
          propertyId: bill.propertyId,
          billId: bill.id,
          billType: bill.billType,
          amount,
          paymentMode,
          receiptNumber: `RCP-2026-${String(Math.floor(Math.random() * 900000) + 100000)}`,
          collectedBy: currentOfficer?.id || 'system',
          latitude: locationHook.location?.latitude || 0,
          longitude: locationHook.location?.longitude || 0,
          paymentDate: new Date().toISOString().replace('T', ' ').substring(0, 19),
        };
        
        setPayments(p => [paymentRecord, ...p]);
        
        return {
          ...bill,
          paidAmount: nextPaid,
          pendingAmount: nextPending,
          status
        };
      }
      return bill;
    }));
  };

  // 3. Add Visit
  const addVisit = (newVisit: Omit<Visit, 'id' | 'visitedAt' | 'officerId' | 'officerName'>) => {
    const newVisitRecord: Visit = {
      ...newVisit,
      id: `v-${Date.now()}`,
      officerId: currentOfficer?.id || 'system',
      officerName: currentOfficer?.name || 'Officer',
      visitedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    setVisits(prev => [newVisitRecord, ...prev]);
    
    // Also update property's last visit date and verification status
    setProperties(prev => prev.map(p => {
      if (p.id === newVisit.propertyId) {
        return {
          ...p,
          lastVisitDate: new Date().toISOString().substring(0, 10),
          verificationStatus: newVisit.status === 'Locked' ? 'Pending' : 'Verified'
        };
      }
      return p;
    }));
  };

  // 4. Add Complaint
  const addComplaint = (newComp: Omit<Complaint, 'id' | 'createdAt' | 'status'>) => {
    const record: Complaint = {
      ...newComp,
      id: `comp-${Date.now()}`,
      status: 'Pending',
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    setComplaints(prev => [record, ...prev]);
  };

  // 5. Add Notice
  const addNotice = (newNotice: Omit<Notice, 'id' | 'deliveredStatus'> & { deliveredStatus: Notice['deliveredStatus'] }) => {
    const record: Notice = {
      ...newNotice,
      id: `not-${Date.now()}`,
      deliveredAt: newNotice.deliveredStatus === 'Delivered' 
        ? new Date().toISOString().replace('T', ' ').substring(0, 19)
        : undefined,
    };
    setNotices(prev => [record, ...prev]);
  };

  // 6. Add Solid Waste Collection
  const addSolidWasteCollection = async (newCol: Omit<SolidWasteCollection, 'id' | 'collectedAt'> & { collectedDate?: string }) => {
    try {
      const res = await fetch(`${BASE_URL}/api/collections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: newCol.propertyId,
          wasteGiven: newCol.wasteGiven,
          isSegregated: newCol.isSegregated,
          photoUrl: newCol.photoUri, // Map frontend photoUri to backend photoUrl
          officerId: currentOfficer?.id || 1,
          collectedDate: newCol.collectedDate
        })
      });

      if (res.ok) {
        // Refresh target date collections list from backend database to sync state
        const targetDate = newCol.collectedDate || new Date().toISOString().substring(0, 10);
        const dateRes = await fetch(`${BASE_URL}/api/collections/by-date?date=${targetDate}`);
        if (dateRes.ok) {
          const dateData = await dateRes.json();
          const mappedCols = dateData.map((c: any) => ({
            id: c.id,
            propertyId: c.propertyId,
            collectedAt: c.collectedAt,
            wasteGiven: c.wasteGiven,
            isSegregated: c.isSegregated,
            photoUri: c.photoUrl, // Map backend photoUrl to frontend photoUri
            smsSent: c.smsSent,
            ownerName: c.ownerName,
            doorNumber: c.doorNumber,
            street: c.street,
            wardNumber: c.wardNumber,
            ownerPhone: c.ownerPhone
          }));
          setCollections(prev => {
            const otherDates = prev.filter(c => !c.collectedAt.startsWith(targetDate));
            return [...mappedCols, ...otherDates];
          });
        }
        return;
      }
    } catch (e) {
      console.warn('Post collection to API failed, using local storage fallback:', (e as any).message);
    }

    const customDate = newCol.collectedDate || new Date().toISOString().substring(0, 10);
    const timeStr = new Date().toTimeString().split(' ')[0];
    const record: SolidWasteCollection = {
      ...newCol,
      id: `col-${Date.now()}`,
      collectedAt: `${customDate} ${timeStr}`,
    };
    const updated = [record, ...collections];
    setCollections(updated);
    AsyncStorage.setItem('app_collections', JSON.stringify(updated)).catch(err => console.error(err));
  };

  // 7. Fetch Solid Waste Collections by Date
  const fetchCollectionsByDate = async (date: string): Promise<SolidWasteCollection[]> => {
    try {
      const res = await fetch(`${BASE_URL}/api/collections/by-date?date=${date}`);
      if (res.ok) {
        const data = await res.json();
        return data.map((c: any) => ({
          id: c.id,
          propertyId: c.propertyId,
          collectedAt: c.collectedAt,
          wasteGiven: c.wasteGiven,
          isSegregated: c.isSegregated,
          photoUri: c.photoUrl,
          smsSent: c.smsSent,
          ownerName: c.ownerName,
          doorNumber: c.doorNumber,
          street: c.street,
          wardNumber: c.wardNumber,
          ownerPhone: c.ownerPhone
        }));
      }
    } catch (e) {
      console.warn(`Failed to fetch collections for date ${date}:`, (e as any).message);
    }
    // Fallback: filter local state collections that match the date prefix
    return collections.filter(c => c.collectedAt.startsWith(date));
  };

  return (
    <AppContext.Provider value={{
      isTamil,
      toggleLanguage,
      currentOfficer,
      loginOfficer,
      logoutOfficer,
      properties,
      bills,
      payments,
      visits,
      complaints,
      notices,
      collections,
      addProperty,
      payBill,
      addVisit,
      addComplaint,
      addNotice,
      addSolidWasteCollection,
      fetchCollectionsByDate,
      locationHook,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
