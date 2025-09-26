'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
} from 'react';
import type { MenuItem, CategorizedMenu } from '@/lib/types';

type MenuContextType = {
  menuItems: MenuItem[];
  addProduct: (newProduct: Omit<MenuItem, 'id'>, category: string) => Promise<void>;
  updateProduct: (updatedProduct: MenuItem, newCategory?: string) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  categories: string[];
  addCategory: (categoryName: string) => Promise<void>;
  updateCategory: (oldName: string, newName: string) => Promise<void>;
  deleteCategory: (categoryName: string) => Promise<void>;
  categorizedMenu: CategorizedMenu;
  setCategorizedMenu: (menu: CategorizedMenu) => void;
  getCategoryForProduct: (productId: string) => string | undefined;
  isCategorizing: boolean;
  setIsCategorizing: (isLoading: boolean) => void;
  isSaving: boolean;
};

const MenuContext = createContext<MenuContextType | undefined>(undefined);

const loadData = async () => {
  try {
    const [menuResponse, categoriesResponse] = await Promise.all([
      fetch('/api/menu'),
      fetch('/api/categories'),
    ]);

    if (menuResponse.ok && categoriesResponse.ok) {
      const [menuData, categoriesData] = await Promise.all([
        menuResponse.json(),
        categoriesResponse.json(),
      ]);
      return {
        menuItems: menuData || [],
        categories: categoriesData || [],
        categorizedMenu: {},
      };
    }
  } catch (error) {
    console.error('Failed to load data:', error);
  }
  return {
    menuItems: [],
    categories: [],
    categorizedMenu: {},
  };
};

const saveData = async (newProduct: Omit<MenuItem, 'id'>) => {
  try {
    const response = await fetch('/api/menu', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newProduct),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    console.log('Data saved successfully');
    return await response.json();
  } catch (error) {
    console.error('Failed to save data:', error);
    throw error;
  }
};

const buildCategorizedMenu = (menuItems: MenuItem[], categories: string[]) => {
  const categorizedMenu: CategorizedMenu = {};

  categories.forEach(category => {
    categorizedMenu[category] = [];
  });

  menuItems.forEach(item => {
    const category = item.category || 'Other';
    if (!categorizedMenu[category]) {
      categorizedMenu[category] = [];
    }
    categorizedMenu[category].push(item);
  });

  return categorizedMenu;
};

export const MenuProvider = ({ children }: { children: ReactNode }) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [categorizedMenu, setCategorizedMenu] = useState<CategorizedMenu>({});
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const initializeData = async () => {
      const { menuItems: loadedMenuItems, categories: loadedCategories } = await loadData();
      setMenuItems(loadedMenuItems);
      setCategories(loadedCategories);
      setCategorizedMenu(buildCategorizedMenu(loadedMenuItems, loadedCategories));
    };
    initializeData();
  }, []);

  const refreshData = useCallback(async () => {
    const { menuItems: loadedMenuItems, categories: loadedCategories } = await loadData();
    setMenuItems(loadedMenuItems);
    setCategories(loadedCategories);
    setCategorizedMenu(buildCategorizedMenu(loadedMenuItems, loadedCategories));
  }, []);

  const updateData = useCallback(async (updatedProduct: MenuItem) => {
    try {
      const response = await fetch('/api/menu', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedProduct),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      console.log('Product updated successfully');
      return await response.json();
    } catch (error) {
      console.error('Failed to update product:', error);
      throw error;
    }
  }, []);

  const deleteData = useCallback(async (id: string) => {
    try {
      const response = await fetch('/api/menu', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      console.log('Product deleted successfully');
      return await response.json();
    } catch (error) {
      console.error('Failed to delete product:', error);
      throw error;
    }
  }, []);

  const addProduct = useCallback(async (newProduct: Omit<MenuItem, 'id'>, category: string) => {
    setIsSaving(true);
    try {
      await saveData({ ...newProduct, category });
      await refreshData();
    } finally {
      setIsSaving(false);
    }
  }, [refreshData]);

  const updateProduct = useCallback(async (updatedProduct: MenuItem, newCategory?: string) => {
    setIsSaving(true);
    try {
      await updateData({ ...updatedProduct, category: newCategory });
      await refreshData();
    } finally {
      setIsSaving(false);
    }
  }, [refreshData, updateData]);

  const deleteProduct = useCallback(async (productId: string) => {
    setIsSaving(true);
    try {
      await deleteData(productId);
      await refreshData();
    } finally {
      setIsSaving(false);
    }
  }, [deleteData, refreshData]);

  const getCategoryForProduct = useCallback((productId: string) => {
    for (const [category, items] of Object.entries(categorizedMenu)) {
      if (items.some(item => item.id === productId)) {
        return category;
      }
    }
    return undefined;
  }, [categorizedMenu]);

  const addCategory = async (categoryName: string) => {
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: categoryName }),
      });
      if (response.ok) {
        await refreshData();
      } else {
        console.error('Failed to add category');
      }
    } catch (error) {
      console.error('Failed to add category:', error);
    }
  };

  const updateCategory = useCallback(async (oldName: string, newName: string) => {
    if (oldName === newName) return;
    try {
      const response = await fetch('/api/categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldName, newName }),
      });
      if (response.ok) {
        await refreshData();
      } else {
        console.error('Failed to update category');
      }
    } catch (error) {
      console.error('Failed to update category:', error);
    }
  }, [refreshData]);

  const deleteCategory = useCallback(async (categoryName: string) => {
    try {
      const response = await fetch('/api/categories', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryName }),
      });
      if (response.ok) {
        await refreshData();
      } else {
        console.error('Failed to delete category');
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  }, [refreshData]);

  return (
    <MenuContext.Provider
      value={{
        menuItems,
        addProduct,
        updateProduct,
        deleteProduct,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        categorizedMenu,
        setCategorizedMenu,
        getCategoryForProduct,
        isCategorizing,
        setIsCategorizing,
        isSaving,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (context === undefined) {
    throw new Error('useMenu must be used within a MenuProvider');
  }
  return context;
};