// components/Sidebar.tsx
import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ActionItem } from './LayoutTypes';


export interface SidebarProps {
  title: string;
  actionItems: ActionItem[];
  activeId: string;
  onSelect: (id: string) => void;
  mobileDropdown?: boolean;
}

const Sidebar: React.FC<SidebarProps> = (props) => {
  const { title, actionItems, activeId, onSelect, mobileDropdown } = props;

  // Group items by section
  const groupedItems = actionItems.reduce((acc, item) => {
    const section = item.section || 'default';
    if (!acc[section]) {
      acc[section] = [];
    }
    acc[section].push(item);
    return acc;
  }, {} as Record<string, ActionItem[]>);

  const sections: string[] = [];
  actionItems.forEach(item => {
    const sec = item.section || 'default';
    if (!sections.includes(sec)) {
      sections.push(sec);
    }
  });

  const [openSubGroups, setOpenSubGroups] = useState<Record<string, boolean>>({});

  const toggleSubGroup = (key: string) => {
    setOpenSubGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSelect(e.target.value);
  };

  return (
    <nav className="sidebar-container">
      <h3 className="sidebar-title">{title}</h3>

      {/* Mobile Dropdown (Optional) */}
      {mobileDropdown && (
        <div className="md:hidden mb-4">
          <select
            value={activeId}
            onChange={handleSelectChange}
            className="w-full p-2 border border-border rounded bg-background text-foreground"
          >
            {sections.map(section => (
              <optgroup key={section} label={section === 'default' ? 'Items' : section}>
                {groupedItems[section].map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      )}

      {/* Desktop List (Always shown if not mobileDropdown, or hidden on mobile if mobileDropdown is true) */}
      <div className={`action-list ${mobileDropdown ? 'hidden md:block' : ''}`}>
        {sections.map(section => (
          <div key={section} className="sidebar-section">
            {section !== 'default' && (
              <h4 className="sidebar-section-header">{section}</h4>
            )}
            {(() => {
              const renderedSubGroups = new Set<string>();
              return groupedItems[section].map((item) => {
                if (!item.subGroup) {
                  const isActive = item.id === activeId;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onSelect(item.id)}
                      className={`action-button ${isActive ? 'active' : ''}`}
                    >
                      <item.icon className="icon" />
                      <span className="item-name">{item.name}</span>
                    </button>
                  );
                }

                const groupKey = `${section}:${item.subGroup}`;
                if (renderedSubGroups.has(groupKey)) return null;
                renderedSubGroups.add(groupKey);

                const subItems = groupedItems[section].filter((s) => s.subGroup === item.subGroup);
                const isGroupActive = subItems.some((s) => s.id === activeId);
                const isExpanded = openSubGroups[groupKey] ?? isGroupActive;
                const GroupIcon = item.subGroupIcon || item.icon;

                return (
                  <div key={groupKey} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => toggleSubGroup(groupKey)}
                      className={`action-button ${isGroupActive ? 'active' : ''}`}
                    >
                      <GroupIcon className="icon" />
                      <span className="item-name flex-1 text-left">{item.subGroup}</span>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 opacity-70" />
                      ) : (
                        <ChevronRight className="w-4 h-4 opacity-70" />
                      )}
                    </button>
                    {isExpanded && (
                      <div className="pl-4 space-y-0.5">
                        {subItems.map((subItem) => {
                          const isActive = subItem.id === activeId;
                          return (
                            <button
                              key={subItem.id}
                              onClick={() => onSelect(subItem.id)}
                              className={`action-button ${isActive ? 'active' : ''}`}
                            >
                              <subItem.icon className="icon" />
                              <span className="item-name">{subItem.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        ))}
      </div>
    </nav>
  );
};

export default Sidebar;