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
  addSolidWasteCollection: (collection: Omit<SolidWasteCollection, 'id' | 'collectedAt'>) => void;
  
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

  // Load persistence configurations (like logged-in officer or language preference)
  useEffect(() => {
    (async () => {
      try {
        const savedLang = await AsyncStorage.getItem('app_lang');
        if (savedLang) {
          setIsTamil(savedLang === 'tamil');
        } else {
          // If no language is saved, save tamil as default
          await AsyncStorage.setItem('app_lang', 'tamil');
        }
        
        const savedOfficer = await AsyncStorage.getItem('app_officer');
        if (savedOfficer) {
          setCurrentOfficer(JSON.parse(savedOfficer));
        }

        const savedCollections = await AsyncStorage.getItem('app_collections');
        if (savedCollections) {
          setCollections(JSON.parse(savedCollections));
        }

        const savedProperties = await AsyncStorage.getItem('app_properties');
        if (savedProperties) {
          setProperties(JSON.parse(savedProperties));
        }
      } catch (e) {
        console.error('Failed to load storage values', e);
      }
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
  const addProperty = (newProp: Omit<Property, 'id' | 'propertyNumber'>) => {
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
      AsyncStorage.setItem('app_properties', JSON.stringify(updated)).catch(e => console.error(e));
      return updated;
    });

    // Create default mock taxes for the new property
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
  const addSolidWasteCollection = (newCol: Omit<SolidWasteCollection, 'id' | 'collectedAt'>) => {
    const record: SolidWasteCollection = {
      ...newCol,
      id: `col-${Date.now()}`,
      collectedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    const updated = [record, ...collections];
    setCollections(updated);
    AsyncStorage.setItem('app_collections', JSON.stringify(updated)).catch(err => console.error(err));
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
