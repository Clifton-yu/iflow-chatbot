'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UnifiedCard } from '@/components/unified-card';

interface CommandItem {
  id: number;
  name: string;
  description: string;
  category: string;
  tags: string[];
  version: number;
  commandId?: string;
  favTimes: number;
  extInfo?: string;
}

export default function CommandsPage() {
  const [items, setItems] = useState<CommandItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 12;

  useEffect(() => {
    loadCategories();
    loadTags();
  }, []);

  useEffect(() => {
    loadItems();
  }, [searchQuery, selectedCategory]);

  const loadCategories = async () => {
    try {
      const response = await fetch('/api/iflow-platform/commands/categories');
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
      const response = await fetch('/api/iflow-platform/commands/tags');
      const data = await response.json();
      console.log('Commands tags API response:', data);
      console.log('tagsZh:', data.data?.tagsZh);
      console.log('tags:', data.data?.tags);
      if (data.success && data.data) {
        const loadedTags = Array.isArray(data.data.tagsZh) && data.data.tagsZh.length > 0
          ? data.data.tagsZh
          : Array.isArray(data.data.tags) && data.data.tags.length > 0
          ? data.data.tags
          : [];
        console.log('Setting tags:', loadedTags);
        console.log('Tags array length:', loadedTags.length);
        setTags(loadedTags);
      }
    } catch (error) {
      console.error('Failed to load tags:', error);
    }
  };

  const loadItems = async () => {
    setIsLoading(true);

    try {
      const response = await fetch('/api/iflow-platform/commands/list', {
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
        const commands = data.data.data || [];

        // 解析字段 - 优先使用中文字段
        const parsedCommands = commands.map((cmd: any) => {
          // 确保 tags 是数组
          let parsedTags = [];
          if (cmd.tagsZh) {
            parsedTags = Array.isArray(cmd.tagsZh) ? cmd.tagsZh : [];
          } else if (cmd.tags) {
            parsedTags = Array.isArray(cmd.tags) ? cmd.tags : [];
          }

          return {
            ...cmd,
            name: cmd.nameZh || cmd.name,
            category: cmd.categoryZh || cmd.category,
            description: cmd.descriptionZh || cmd.description,
            tags: parsedTags,
          };
        });

        setItems(parsedCommands);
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

  // 客户端分页
  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredItems.slice(startIndex, endIndex);
  }, [filteredItems, currentPage]);

  // 当过滤条件变化时，重置到第一页
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedTag]);

  const handleInstall = async (id: string) => {
    const command = items.find((c) => c.id.toString() === id);
    if (!command) return;

    try {
      const extInfo = typeof command.extInfo === 'string' ? JSON.parse(command.extInfo) : command.extInfo;
      const downloadUrl = extInfo?.url;

      if (downloadUrl) {
        window.open(downloadUrl, '_blank');
      } else {
        console.error('No download URL found');
      }
    } catch (error) {
      console.error('Failed to install command:', error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="border-b px-6 py-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h2 className="text-2xl font-bold">指令</h2>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-66 border-r bg-muted/10 p-6 space-y-6 flex-shrink-0">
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

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索指令"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>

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
                <div className="grid grid-cols-4 grid-rows-3 gap-4" style={{ height: 'calc(100% - 48px)' }}>
                  {paginatedItems.map((item) => (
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
