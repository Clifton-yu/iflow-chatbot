'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UnifiedCard } from '@/components/unified-card';

interface WorkflowItem {
  id: number;
  name: string;
  description: string;
  category: string;
  tags: string[];
  version: number;
  workflowId: string;
  favTimes: number;
  extInfo?: string;
}

export default function WorkflowsPage() {
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const ITEMS_PER_PAGE = 12; // 4列 × 3行

  // 加载分类和标签
  useEffect(() => {
    loadCategories();
    loadTags();
  }, []);

  // 加载数据
  useEffect(() => {
    loadItems();
  }, [currentPage, searchQuery, selectedCategory]);

  const loadCategories = async () => {
    try {
      const response = await fetch('/api/iflow-platform/workflows/categories');
      const data = await response.json();
      if (data.success && data.data) {
        setCategories(data.data.categoriesZh || []);
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadTags = async () => {
    try {
      const response = await fetch('/api/iflow-platform/workflows/tags');
      const data = await response.json();
      if (data.success && data.data) {
        setTags(data.data.tagsZh || []);
      }
    } catch (error) {
      console.error('Failed to load tags:', error);
    }
  };

  const loadItems = async () => {
    setIsLoading(true);

    try {
      const response = await fetch('/api/iflow-platform/workflows/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          page: currentPage,
          size: ITEMS_PER_PAGE,
          language: 'zh',
          name: searchQuery,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
        }),
      });

      const data = await response.json();

      if (data.success && data.data) {
        const workflows = data.data.data || [];

        // 解析字段 - workflow 返回的是 JSON 字符串，需要 parse
        const parsedWorkflows = workflows.map((wf: any) => {
          try {
            // 解析 name
            let parsedName = wf.name;
            if (typeof wf.name === 'string' && wf.name.startsWith('{')) {
              const nameObj = JSON.parse(wf.name);
              parsedName = nameObj.zh || nameObj.en || wf.name;
            }

            // 解析 category
            let parsedCategory = wf.category;
            if (typeof wf.category === 'string' && wf.category.startsWith('{')) {
              const categoryObj = JSON.parse(wf.category);
              parsedCategory = categoryObj.zh || categoryObj.en || wf.category;
            }

            // 解析 description
            let parsedDescription = wf.description;
            if (typeof wf.description === 'string' && wf.description.startsWith('{')) {
              const descObj = JSON.parse(wf.description);
              parsedDescription = descObj.zh || descObj.en || wf.description;
            }

            // 解析 tags
            let parsedTags = [];
            if (typeof wf.tags === 'string' && wf.tags.startsWith('{')) {
              const tagsObj = JSON.parse(wf.tags);
              const tagsStr = tagsObj.zh || tagsObj.en || '';
              parsedTags = tagsStr ? tagsStr.split(',').map((t: string) => t.trim()).filter((t: string) => t) : [];
            } else if (Array.isArray(wf.tags)) {
              parsedTags = wf.tags;
            }

            return {
              ...wf,
              name: parsedName,
              category: parsedCategory,
              description: parsedDescription,
              tags: parsedTags,
            };
          } catch (e) {
            console.error('Parse workflow error:', e, wf);
            return {
              ...wf,
              tags: Array.isArray(wf.tags) ? wf.tags : [],
            };
          }
        });

        setItems(parsedWorkflows);
        setTotalPages(data.data.totalPages || Math.ceil(data.data.total / ITEMS_PER_PAGE));
      }
    } catch (error) {
      console.error('Failed to load items:', error);
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  // 客户端过滤（只过滤标签，分类由服务端过滤）
  const filteredItems = useMemo(() => {
    let filtered = items;

    // 标签过滤
    if (selectedTag !== 'all') {
      filtered = filtered.filter((item) => {
        if (!item.tags || !Array.isArray(item.tags)) return false;
        return item.tags.includes(selectedTag);
      });
    }

    return filtered;
  }, [items, selectedTag]);


  const handleInstall = async (id: string) => {
    const workflow = items.find((w) => w.id.toString() === id);
    if (!workflow) return;

    try {
      // 解析 extInfo 获取下载链接
      const extInfo = typeof workflow.extInfo === 'string' ? JSON.parse(workflow.extInfo) : workflow.extInfo;
      const downloadUrl = extInfo?.url;

      if (downloadUrl) {
        // 打开下载链接
        window.open(downloadUrl, '_blank');
      } else {
        console.error('No download URL found');
      }
    } catch (error) {
      console.error('Failed to install workflow:', error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top Header */}
      <div className="border-b px-6 py-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h2 className="text-2xl font-bold">工作流</h2>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <div className="w-66 border-r bg-muted/10 p-6 space-y-6 flex-shrink-0">
          {/* Categories */}
          <div>
            <h3 className="text-sm font-semibold mb-3">类别</h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategory('all')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-sm transition-colors',
                  selectedCategory === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background border hover:bg-muted'
                )}
              >
                全部分类
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-sm transition-colors',
                    selectedCategory === category
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border hover:bg-muted'
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3">标签</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedTag('all')}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-sm transition-colors',
                    selectedTag === 'all'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border hover:bg-muted'
                  )}
                >
                  全部标签
                </button>
                {tags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(tag)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-sm transition-colors',
                      selectedTag === tag
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-background border hover:bg-muted'
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search Bar */}
          <div className="px-6 py-4 border-b">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索工作流"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {/* Items Grid */}
          <div className="flex-1 p-6 overflow-hidden flex flex-col relative">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">
                  {searchQuery
                    ? `没有找到匹配 "${searchQuery}" 的内容`
                    : selectedTag !== 'all'
                    ? '没有匹配所选标签的内容'
                    : selectedCategory !== 'all'
                    ? '该分类下暂无数据'
                    : '暂无数据'}
                </p>
              </div>
            ) : (
              <>
                {/* 卡片网格区域 */}
                <div className="grid grid-cols-4 grid-rows-3 gap-4" style={{ height: 'calc(100% - 48px)' }}>
                  {filteredItems.slice(0, 12).map((item) => (
                    <UnifiedCard
                      key={item.id}
                      id={item.id.toString()}
                      name={item.name}
                      category={item.category}
                      version={item.version}
                      description={item.description}
                      tags={item.tags}
                      usageCount={item.favTimes}
                      onInstall={handleInstall}
                    />
                  ))}
                </div>

                {/* 分页控件 */}
                {totalPages > 1 && (
                  <div className="absolute bottom-6 right-6 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      第 {currentPage} / {totalPages} 页
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
