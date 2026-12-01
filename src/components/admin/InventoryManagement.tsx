import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { InventoryItem } from '../../types';
import { printIsolatedContent } from '../../utils/printUtils';
import { 
  Boxes, 
  Search, 
  Plus, 
  AlertTriangle, 
  CheckCircle, 
  Package, 
  X, 
  ArrowUpRight, 
  ArrowDownRight, 
  RotateCw,
  Edit2,
  Trash2,
  Printer,
  Calendar,
  Copy,
  Check,
  Filter,
  AlertCircle,
  FileSpreadsheet,
  Layers,
  Building2,
  DollarSign,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export const InventoryManagement: React.FC = () => {
  const { 
    inventory, 
    addInventoryItem, 
    updateInventoryStock, 
    updateInventoryItem, 
    deleteInventoryItem, 
    settings, 
    refreshData 
  } = useLab();

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Copy & Toast
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Add Item Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('Reagents');
  const [batchNumber, setBatchNumber] = useState('');
  const [currentStock, setCurrentStock] = useState(100);
  const [minStockAlert, setMinStockAlert] = useState(25);
  const [unit, setUnit] = useState('Units');
  const [unitCost, setUnitCost] = useState(150);
  const [expiryDate, setExpiryDate] = useState('2027-06-30');
  const [supplierName, setSupplierName] = useState('BD Diagnostics India');

  // Edit Item Form states
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<InventoryItem['category']>('Reagents');
  const [editBatchNumber, setEditBatchNumber] = useState('');
  const [editCurrentStock, setEditCurrentStock] = useState<number>(0);
  const [editMinStockAlert, setEditMinStockAlert] = useState<number>(0);
  const [editUnit, setEditUnit] = useState('Units');
  const [editUnitCost, setEditUnitCost] = useState<number>(0);
  const [editExpiryDate, setEditExpiryDate] = useState('');
  const [editSupplierName, setEditSupplierName] = useState('');

  // 1-Click Copy helper
  const handleCopy = (text: string, key: string, label: string) => {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Fallback copy failed:', err);
      }
    }

    setCopiedKey(key);
    setToastMsg(`Copied ${label}: ${text}`);
    setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Categories list
  const categoriesList: InventoryItem['category'][] = [
    'Reagents',
    'Collection Tubes',
    'Test Kits',
    'Syringes & Needles',
    'Slides & Glassware',
    'Consumables'
  ];

  // Filtered Inventory items
  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      // Search query check across name, batchNumber, supplierName, category, and ID
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        item.name.toLowerCase().includes(q) ||
        item.batchNumber.toLowerCase().includes(q) ||
        item.supplierName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );

      // Category check
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;

      // Status check
      let matchesStatus = true;
      if (selectedStatus === 'Out of Stock') {
        matchesStatus = item.currentStock <= 0;
      } else if (selectedStatus === 'Low Stock') {
        matchesStatus = item.currentStock > 0 && item.currentStock <= item.minStockAlert;
      } else if (selectedStatus === 'In Stock') {
        matchesStatus = item.currentStock > item.minStockAlert;
      }

      // Calendar Expiry Date range check
      const expDate = item.expiryDate ? item.expiryDate.split('T')[0] : '';
      let matchesDate = true;
      if (fromDate) {
        if (!expDate || expDate < fromDate) matchesDate = false;
      }
      if (toDate) {
        if (!expDate || expDate > toDate) matchesDate = false;
      }

      return matchesSearch && matchesCategory && matchesStatus && matchesDate;
    });
  }, [inventory, searchQuery, selectedCategory, selectedStatus, fromDate, toDate]);

  // Pagination calculations
  const totalEntries = filteredInventory.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalEntries);
  const paginatedInventory = filteredInventory.slice(startIndex, endIndex);

  // Statistics counters
  const totalItemsCount = inventory.length;
  const outOfStockCount = inventory.filter(i => i.currentStock <= 0).length;
  const lowStockCount = inventory.filter(i => i.currentStock > 0 && i.currentStock <= i.minStockAlert).length;
  const inStockCount = inventory.filter(i => i.currentStock > i.minStockAlert).length;
  const totalValuation = inventory.reduce((sum, i) => sum + (i.currentStock * (i.unitCost || 0)), 0);

  // Handle Add Item
  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !batchNumber.trim()) return;

    addInventoryItem({
      name: name.trim(),
      category,
      batchNumber: batchNumber.trim(),
      currentStock: Number(currentStock),
      minStockAlert: Number(minStockAlert),
      unit: unit.trim() || 'Units',
      unitCost: Number(unitCost) || 0,
      expiryDate,
      supplierName: supplierName.trim() || 'Laboratory Supplies Ltd'
    });

    setIsAddModalOpen(false);
    setName('');
    setBatchNumber('');
    setToastMsg(`Registered warehouse item: "${name}" (${batchNumber})`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Open Edit Modal
  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditBatchNumber(item.batchNumber);
    setEditCurrentStock(item.currentStock);
    setEditMinStockAlert(item.minStockAlert);
    setEditUnit(item.unit);
    setEditUnitCost(item.unitCost || 0);
    setEditExpiryDate(item.expiryDate ? item.expiryDate.split('T')[0] : '');
    setEditSupplierName(item.supplierName);
  };

  // Save Edit Item
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim()) return;

    const newStockNum = Number(editCurrentStock);
    updateInventoryItem(editingItem.id, {
      name: editName.trim(),
      category: editCategory,
      batchNumber: editBatchNumber.trim(),
      currentStock: newStockNum,
      minStockAlert: Number(editMinStockAlert),
      unit: editUnit.trim() || 'Units',
      unitCost: Number(editUnitCost) || 0,
      expiryDate: editExpiryDate,
      supplierName: editSupplierName.trim()
    });

    setEditingItem(null);
    setToastMsg(`Updated item: "${editName}" successfully!`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Confirm Delete Item
  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    deleteInventoryItem(deletingItem.id);
    setToastMsg(`Deleted inventory item: "${deletingItem.name}" (${deletingItem.batchNumber})`);
    setDeletingItem(null);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Handle Quick Stock Adjust (+10 / -5)
  const handleAdjustStock = (item: InventoryItem, delta: number) => {
    const newStock = Math.max(0, item.currentStock + delta);
    updateInventoryStock(item.id, newStock);
    
    if (newStock <= 0) {
      setToastMsg(`⚠️ Stock reached ZERO for "${item.name}"! Logged Out of Stock alert to Notifications.`);
    } else if (newStock <= item.minStockAlert) {
      setToastMsg(`⚠️ Low stock warning for "${item.name}" (${newStock} ${item.unit} remaining).`);
    } else {
      setToastMsg(`Updated stock for "${item.name}": ${newStock} ${item.unit}`);
    }
    setTimeout(() => setToastMsg(null), 3500);
  };

  // PDF Print with Full Warehouse Audit & Stock Summary Box
  const handlePrintA4 = () => {
    const dateRangeLabel = fromDate || toDate
      ? `Audit Range: ${fromDate || 'Start'} to ${toDate || 'End'}`
      : `Audit Date: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}`;

    const fullHtml = `
      <div style="max-width: 960px; margin: 0 auto; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #1e3a8a;">${settings.labName}</h1>
            <p style="margin: 3px 0; font-size: 11px; color: #64748b;">${settings.tagline} • Ph: ${settings.phone} • NABL: ${settings.nablAccreditationNumber}</p>
            <p style="margin: 1px 0; font-size: 10px; color: #94a3b8;">${settings.address}, ${settings.cityState}</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 14px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.5px;">REAGENTS & CONSUMABLES AUDIT REPORT</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px; font-weight: 600;">${dateRangeLabel}</div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">Generated on: ${new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- Prominent Warehouse Stock Summary Box -->
        <div style="margin: 16px 0 20px 0; padding: 16px 20px; background: #f8fafc; border: 2px solid #2563eb; border-radius: 12px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; text-transform: uppercase; color: #475569; font-weight: 800; letter-spacing: 0.5px;">
              WAREHOUSE STOCK AUDIT STATUS
            </div>
            <div style="font-size: 24px; font-weight: 900; color: #0f172a; margin-top: 3px;">
              ${filteredInventory.length} Items Audited
            </div>
            <div style="font-size: 11px; color: #64748b; margin-top: 2px;">
              Total Estimated Stock Valuation: <b style="color: #059669; font-family: monospace;">₹${totalValuation.toLocaleString('en-IN')}</b>
            </div>
          </div>

          <div style="display: flex; gap: 16px; border-left: 1px solid #cbd5e1; padding-left: 20px; text-align: center;">
            <div>
              <div style="font-size: 10px; color: #059669; font-weight: bold; text-transform: uppercase;">In Stock</div>
              <div style="font-size: 16px; font-weight: 800; color: #059669; font-family: monospace;">${inStockCount}</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #d97706; font-weight: bold; text-transform: uppercase;">Low Stock</div>
              <div style="font-size: 16px; font-weight: 800; color: #d97706; font-family: monospace;">${lowStockCount}</div>
            </div>
            <div>
              <div style="font-size: 10px; color: #dc2626; font-weight: bold; text-transform: uppercase;">Out of Stock</div>
              <div style="font-size: 16px; font-weight: 800; color: #dc2626; font-family: monospace;">${outOfStockCount}</div>
            </div>
          </div>
        </div>

        <!-- Inventory Table -->
        <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
          <thead>
            <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Item Name</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Category</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Batch / Lot No</th>
              <th style="padding: 8px 10px; text-align: center; font-weight: 700; color: #334155;">Current Stock</th>
              <th style="padding: 8px 10px; text-align: center; font-weight: 700; color: #334155;">Alert Limit</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Expiry Date</th>
              <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">Supplier Name</th>
              <th style="padding: 8px 10px; text-align: right; font-weight: 700; color: #334155;">Item Value (₹)</th>
              <th style="padding: 8px 10px; text-align: center; font-weight: 700; color: #334155;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredInventory.length === 0 ? `
              <tr>
                <td colspan="9" style="padding: 24px; text-align: center; color: #94a3b8; font-style: italic;">
                  No warehouse inventory items found matching the audit filter.
                </td>
              </tr>
            ` : filteredInventory.map((item, idx) => {
              const isOut = item.currentStock <= 0;
              const isLow = item.currentStock > 0 && item.currentStock <= item.minStockAlert;
              const statusColor = isOut ? '#dc2626' : isLow ? '#d97706' : '#059669';
              const statusBg = isOut ? '#fee2e2' : isLow ? '#fef3c7' : '#d1fae5';
              const statusLabel = isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock';
              const itemTotalVal = item.currentStock * (item.unitCost || 0);

              return `
                <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                  <td style="padding: 7px 10px; font-weight: 700; color: #0f172a;">${item.name}</td>
                  <td style="padding: 7px 10px; color: #475569;">${item.category}</td>
                  <td style="padding: 7px 10px; font-family: monospace; color: #2563eb; font-weight: 600;">${item.batchNumber}</td>
                  <td style="padding: 7px 10px; text-align: center; font-family: monospace; font-weight: bold; color: ${isOut ? '#dc2626' : '#0f172a'};">
                    ${item.currentStock} ${item.unit}
                  </td>
                  <td style="padding: 7px 10px; text-align: center; font-family: monospace; color: #64748b;">
                    ${item.minStockAlert} ${item.unit}
                  </td>
                  <td style="padding: 7px 10px; font-family: monospace; color: #475569;">${item.expiryDate}</td>
                  <td style="padding: 7px 10px; color: #334155;">${item.supplierName}</td>
                  <td style="padding: 7px 10px; text-align: right; font-family: monospace; font-weight: bold; color: #0f172a;">
                    ₹${itemTotalVal.toLocaleString('en-IN')}<br/>
                    <span style="font-size: 9px; color: #64748b; font-weight: normal;">₹${item.unitCost || 0} / ${item.unit}</span>
                  </td>
                  <td style="padding: 7px 10px; text-align: center;">
                    <span style="background: ${statusBg}; color: ${statusColor}; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: bold;">
                      ${statusLabel}
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #e2e8f0; border-top: 2px solid #94a3b8; font-weight: bold;">
              <td colspan="7" style="padding: 9px; text-transform: uppercase;">TOTAL AUDIT REGISTER (${filteredInventory.length} ACTIVE RECORDS)</td>
              <td style="padding: 9px; text-align: right; font-family: monospace; color: #059669; font-weight: 900; font-size: 12px;">
                ₹${totalValuation.toLocaleString('en-IN')}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>

        <!-- Sign-off & Audit Notice -->
        <div style="margin-top: 36px; display: flex; justify-content: space-between; align-items: flex-end; padding-top: 16px; border-top: 1px solid #cbd5e1;">
          <div style="font-size: 10px; color: #64748b;">
            <div>Biomedical Quality Assurance & Warehouse Material Management</div>
            <div>All batches validated against manufacturer cold chain storage protocol.</div>
          </div>
          <div style="text-align: center;">
            <div style="font-family: monospace; font-size: 11px; font-weight: bold; color: #0f172a; margin-bottom: 4px;">PURNA BANERJEE</div>
            <div style="border-top: 1px solid #0f172a; width: 150px; margin: 0 auto; padding-top: 2px; font-size: 10px; color: #475569;">
              Central Store & Warehouse In-Charge
            </div>
          </div>
        </div>

      </div>
    `;

    printIsolatedContent(fullHtml, { isThermal: false, title: 'Warehouse_Inventory_Stock_Report' });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Inventory & Stock Management
          </h2>
        </div>

        {/* Action Buttons: Refresh, PDF Print, Add Stock Item */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Quick status pill counters */}
          <div className="hidden sm:flex items-center gap-1.5 mr-2 text-[11px] font-semibold">
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg">
              {inStockCount} In Stock
            </span>
            {lowStockCount > 0 && (
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg">
                {lowStockCount} Low Stock
              </span>
            )}
            {outOfStockCount > 0 && (
              <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg animate-pulse">
                {outOfStockCount} Out of Stock
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Inventory"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* PDF Print Button (User Request) */}
          <button
            type="button"
            onClick={handlePrintA4}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold border border-slate-300 shadow-2xs transition hover:border-slate-400"
            title="Print PDF Inventory Audit Report"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Print PDF</span>
          </button>

          {/* Add Stock Item Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock Item</span>
          </button>
        </div>
      </div>

      {/* Filter Controls: Search with Red Cross Sign & Calendar Date Pickers */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        
        {/* Search bar with Red Cross Sign (User Request) */}
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search inventory, batch no, supplier, category..."
            className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition shadow-2xs"
          />
          {/* Red Cross Sign to clear search */}
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Show entries dropdown & Calendar Date Pickers & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          
          {/* Show entries dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-bold outline-none cursor-pointer"
            >
              {[10, 20, 30, 40, 50, 100].map(size => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">entries</span>
          </div>

          {/* From Expiry Date */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500">Exp From:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs outline-none cursor-pointer font-mono"
            />
            {fromDate && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                title="Clear from date"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* To Expiry Date */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500">Exp To:</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs outline-none cursor-pointer font-mono"
            />
            {toDate && (
              <button
                type="button"
                onClick={() => {
                  setToDate('');
                  setCurrentPage(1);
                }}
                className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                title="Clear to date"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              {categoriesList.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>

          {/* Reset Filters Button */}
          {(fromDate || toDate || searchQuery || selectedCategory !== 'ALL' || selectedStatus !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSearchQuery('');
                setSelectedCategory('ALL');
                setSelectedStatus('ALL');
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold transition border border-red-200"
              title="Reset all filters"
            >
              Reset Filters
            </button>
          )}

        </div>

      </div>

      {/* Inventory Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <th className="py-3 px-4">Item Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Batch / Lot No</th>
                <th className="py-3 px-4 text-center">Current Stock</th>
                <th className="py-3 px-4 text-center">Alert Limit</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4 text-right">Item Value (₹)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Stock Action</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500">
                    <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No warehouse inventory items found.</p>
                    <p className="text-[11px] text-slate-400 mt-1">Try clearing your search query or calendar date filters.</p>
                  </td>
                </tr>
              ) : (
                paginatedInventory.map((item) => {
                  const isOut = item.currentStock <= 0;
                  const isLow = item.currentStock > 0 && item.currentStock <= item.minStockAlert;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      
                      {/* Item Name */}
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {item.name}
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-medium border border-slate-200">
                          {item.category}
                        </span>
                      </td>

                      {/* Batch / Lot No with 1-Click Copy */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-slate-600">
                          <span>{item.batchNumber}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.batchNumber, `batch-${item.id}`, 'Batch Number')}
                            className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition"
                            title="Copy Batch Number"
                          >
                            {copiedKey === `batch-${item.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Current Stock */}
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                        <span className={isOut ? 'text-red-600 font-extrabold' : isLow ? 'text-amber-600' : ''}>
                          {item.currentStock} {item.unit}
                        </span>
                      </td>

                      {/* Alert Limit */}
                      <td className="py-3 px-4 text-center font-mono text-slate-500">
                        {item.minStockAlert} {item.unit}
                      </td>

                      {/* Expiry Date */}
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {item.expiryDate}
                      </td>

                      {/* Supplier */}
                      <td className="py-3 px-4 text-slate-700">
                        {item.supplierName}
                      </td>

                      {/* Item Value: ₹ (User Request - Red colour column section) */}
                      <td className="py-3 px-4 text-right">
                        <div className="font-mono font-bold text-slate-900">
                          ₹{(item.currentStock * (item.unitCost || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          ₹{(item.unitCost || 0).toLocaleString('en-IN')} / {item.unit}
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isOut ? 'bg-red-100 text-red-800 border border-red-300 animate-pulse' :
                          isLow ? 'bg-amber-100 text-amber-800 border border-amber-300' : 
                          'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>

                      {/* Stock Action (+10 / -5 with Out of Stock auto-notification) */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(item, 10)}
                            className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded-lg border border-emerald-200 transition text-[11px]"
                            title="Stock In (+10)"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(item, -5)}
                            className="px-2.5 py-1 bg-red-50 text-red-700 hover:bg-red-100 font-bold rounded-lg border border-red-200 transition text-[11px]"
                            title="Stock Out (-5) - Logs notification when reaching zero"
                          >
                            -5
                          </button>
                        </div>
                      </td>

                      {/* Actions: Edit & Delete (User Request) */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Edit Stock Item"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete Stock Item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Total Inventory Summary Footer */}
            <tfoot className="border-t-2 border-slate-300 bg-slate-100/90 font-bold">
              <tr>
                <td colSpan={7} className="py-3.5 px-4 text-slate-900 uppercase tracking-wide text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold flex items-center gap-2">
                      <Boxes className="w-4 h-4 text-blue-600" />
                      TOTAL INVENTORY REGISTER
                    </span>
                    <span className="text-[11px] font-normal text-slate-500 font-mono">
                      {filteredInventory.length} of {inventory.length} Warehouse Records
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-mono font-extrabold text-emerald-700 text-xs">
                  ₹{totalValuation.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td colSpan={3} className="py-3.5 px-4"></td>
              </tr>
            </tfoot>

          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-slate-50/75 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            {totalEntries > 0 ? (
              <span>Showing <strong>{startIndex + 1}</strong> to <strong>{endIndex}</strong> of <strong>{totalEntries}</strong> entries</span>
            ) : (
              <span>Showing 0 entries</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(page => page === 1 || page === totalPages || Math.abs(page - safeCurrentPage) <= 2)
                .map((page, idx, arr) => {
                  const prevPage = arr[idx - 1];
                  return (
                    <React.Fragment key={page}>
                      {prevPage && page - prevPage > 1 && (
                        <span className="px-1 text-slate-400">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                          safeCurrentPage === page
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>
            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 font-medium cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add Stock Item Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Add Laboratory Inventory Reagent / Stock
                  </h3>
                  <p className="text-[11px] text-slate-500">Register new consumable batch with expiration and reorder threshold alerts.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="space-y-3.5 text-xs mt-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sysmex Cellpack Reagent 20L"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {categoriesList.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Batch / Lot Number *</label>
                  <input
                    type="text"
                    required
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    placeholder="e.g. BATCH-2026-99"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={currentStock}
                    onChange={(e) => setCurrentStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Min Reorder Alert</label>
                  <input
                    type="number"
                    min={1}
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="e.g. Tubes, Kits, Units"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Item Value: ₹ *</span>
                    <span className="text-[10px] text-slate-400 font-normal">Per Unit</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold font-mono">₹</span>
                    <input
                      type="number"
                      required
                      min={0}
                      value={unitCost}
                      onChange={(e) => setUnitCost(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold text-slate-900"
                    />
                  </div>
                  {currentStock > 0 && unitCost > 0 && (
                    <span className="text-[10px] text-emerald-600 font-mono mt-1 block">
                      Est. Total Batch Value: ₹{(currentStock * unitCost).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Supplier Name</label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="e.g. BD Diagnostics India"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal (User Request) */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Stock Item
                  </h3>
                  <span className="text-[11px] font-mono text-blue-600">{editingItem.id} • {editingItem.batchNumber}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs mt-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  >
                    {categoriesList.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Batch / Lot Number *</label>
                  <input
                    type="text"
                    required
                    value={editBatchNumber}
                    onChange={(e) => setEditBatchNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Current Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={editCurrentStock}
                    onChange={(e) => setEditCurrentStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Min Reorder Alert</label>
                  <input
                    type="number"
                    min={1}
                    value={editMinStockAlert}
                    onChange={(e) => setEditMinStockAlert(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Item Value: ₹ *</span>
                    <span className="text-[10px] text-slate-400 font-normal">Per Unit</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold font-mono">₹</span>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editUnitCost}
                      onChange={(e) => setEditUnitCost(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono font-bold text-slate-900"
                    />
                  </div>
                  {editCurrentStock > 0 && editUnitCost > 0 && (
                    <span className="text-[10px] text-emerald-600 font-mono mt-1 block">
                      Est. Total Batch Value: ₹{(editCurrentStock * editUnitCost).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={editExpiryDate}
                    onChange={(e) => setEditExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Supplier Name</label>
                <input
                  type="text"
                  value={editSupplierName}
                  onChange={(e) => setEditSupplierName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (User Request) */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Stock Item</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Item Name:</span>
                <span className="font-semibold text-slate-800 text-right">{deletingItem.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <span className="text-slate-700">{deletingItem.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Batch / Lot No:</span>
                <span className="font-mono font-bold text-slate-800">{deletingItem.batchNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Stock:</span>
                <span className="font-mono font-bold text-slate-800">{deletingItem.currentStock} {deletingItem.unit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Supplier:</span>
                <span className="text-slate-700">{deletingItem.supplierName}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-5">
              Are you sure you want to permanently remove this stock item from the laboratory warehouse inventory ledger?
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold shadow-xs transition"
              >
                Yes, Delete Stock Item
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
