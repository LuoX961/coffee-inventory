// 默认标签预设
const DEFAULT_TAGS = {
    origin: ['埃塞俄比亚', '哥伦比亚', '肯尼亚', '巴西', '云南', '危地马拉', '巴拿马'],
    variety: ['阿拉比卡', '瑰夏', '铁皮卡', '波旁', '卡杜拉', '卡蒂姆'],
    process: ['水洗', '日晒', '蜜处理', '厌氧发酵'],
    roast: ['浅烘', '中烘', '深烘'],
    roaster: [] // 烘焙商留空，由用户自定义
};

const TAG_LABELS = {
    origin: '产地',
    variety: '豆种',
    process: '处理法',
    roast: '烘焙度',
    roaster: '烘焙商'
};

// 标签管理
class TagManager {
    constructor() {
        this.tags = this.loadTags();
    }

    loadTags() {
        const saved = localStorage.getItem('customTags');
        if (saved) {
            return JSON.parse(saved);
        }
        return JSON.parse(JSON.stringify(DEFAULT_TAGS));
    }

    saveTags() {
        localStorage.setItem('customTags', JSON.stringify(this.tags));
    }

    getTags(category) {
        return this.tags[category] || [];
    }

    addTag(category, tag) {
        if (!this.tags[category]) {
            this.tags[category] = [];
        }
        if (!this.tags[category].includes(tag)) {
            this.tags[category].push(tag);
            this.saveTags();
            return true;
        }
        return false;
    }

    removeTag(category, tag) {
        if (this.tags[category]) {
            this.tags[category] = this.tags[category].filter(t => t !== tag);
            this.saveTags();
        }
    }

    getAllCategories() {
        return Object.keys(this.tags);
    }
}

// 数据管理
class CoffeeInventory {
    constructor() {
        this.beans = this.loadBeans();
        this.currentEditId = null;
        this.currentUseId = null;
    }

    loadBeans() {
        const data = localStorage.getItem('coffeeBeans');
        return data ? JSON.parse(data) : [];
    }

    saveBeans() {
        localStorage.setItem('coffeeBeans', JSON.stringify(this.beans));
    }

    addBean(data) {
        const bean = {
            id: Date.now().toString(),
            name: data.name,
            amount: parseFloat(data.amount),
            originalAmount: parseFloat(data.amount),
            price: parseFloat(data.price),
            purchaseDate: data.purchaseDate,
            roastDate: data.roastDate || '',
            origin: data.origin || '',
            variety: data.variety || '',
            process: data.process || '',
            roast: data.roast || '',
            roaster: data.roaster || '',
            note: data.note || '',
            createdAt: new Date().toISOString()
        };
        this.beans.push(bean);
        this.saveBeans();
        return bean;
    }

    updateBean(id, data) {
        const bean = this.beans.find(b => b.id === id);
        if (bean) {
            bean.name = data.name;
            bean.amount = parseFloat(data.amount);
            bean.price = parseFloat(data.price);
            bean.purchaseDate = data.purchaseDate;
            bean.roastDate = data.roastDate || '';
            bean.origin = data.origin || '';
            bean.variety = data.variety || '';
            bean.process = data.process || '';
            bean.roast = data.roast || '';
            bean.roaster = data.roaster || '';
            bean.note = data.note || '';
            this.saveBeans();
        }
    }

    useBean(id, amount) {
        const bean = this.beans.find(b => b.id === id);
        if (bean) {
            bean.amount = Math.max(0, bean.amount - parseFloat(amount));
            this.saveBeans();
        }
    }

    deleteBean(id) {
        this.beans = this.beans.filter(b => b.id !== id);
        this.saveBeans();
    }

    searchBeans(query) {
        if (!query) return this.beans;
        const lowerQuery = query.toLowerCase();
        return this.beans.filter(b =>
            b.name.toLowerCase().includes(lowerQuery) ||
            (b.origin && b.origin.toLowerCase().includes(lowerQuery)) ||
            (b.variety && b.variety.toLowerCase().includes(lowerQuery)) ||
            (b.roaster && b.roaster.toLowerCase().includes(lowerQuery)) ||
            (b.note && b.note.toLowerCase().includes(lowerQuery))
        );
    }

    getBeans() {
        return this.beans.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    // 统计相关
    getMonthlySpending() {
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        return this.beans
            .filter(b => b.purchaseDate && b.purchaseDate.startsWith(currentMonth))
            .reduce((sum, b) => sum + b.price, 0);
    }

    getYearlySpending() {
        const now = new Date();
        const currentYear = now.getFullYear().toString();

        return this.beans
            .filter(b => b.purchaseDate && b.purchaseDate.startsWith(currentYear))
            .reduce((sum, b) => sum + b.price, 0);
    }

    getTotalInventoryValue() {
        return this.beans.reduce((sum, b) => {
            const pricePerGram = b.originalAmount > 0 ? b.price / b.originalAmount : 0;
            return sum + (b.amount * pricePerGram);
        }, 0);
    }

    // 消耗量统计
    getMonthlyConsumption() {
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        return this.beans
            .filter(b => b.purchaseDate && b.purchaseDate.startsWith(currentMonth))
            .reduce((sum, b) => sum + (b.originalAmount - b.amount), 0);
    }

    getYearlyConsumption() {
        const now = new Date();
        const currentYear = now.getFullYear().toString();

        return this.beans
            .filter(b => b.purchaseDate && b.purchaseDate.startsWith(currentYear))
            .reduce((sum, b) => sum + (b.originalAmount - b.amount), 0);
    }

    getTotalConsumption() {
        return this.beans.reduce((sum, b) => sum + (b.originalAmount - b.amount), 0);
    }

    getMonthlyTrends(metric = 'money') {
        const stats = {};

        this.beans.forEach(bean => {
            if (!bean.purchaseDate) return;
            const month = bean.purchaseDate.substring(0, 7); // YYYY-MM
            if (!stats[month]) {
                stats[month] = 0;
            }
            if (metric === 'money') {
                stats[month] += bean.price;
            } else {
                stats[month] += (bean.originalAmount - bean.amount);
            }
        });

        return Object.entries(stats)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .slice(0, 6)
            .map(([month, amount]) => ({ label: month, amount }));
    }

    getYearlyTrends(metric = 'money') {
        const stats = {};

        this.beans.forEach(bean => {
            if (!bean.purchaseDate) return;
            const year = bean.purchaseDate.substring(0, 4); // YYYY
            if (!stats[year]) {
                stats[year] = 0;
            }
            if (metric === 'money') {
                stats[year] += bean.price;
            } else {
                stats[year] += (bean.originalAmount - bean.amount);
            }
        });

        return Object.entries(stats)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([year, amount]) => ({ label: year, amount }));
    }

    getTagStats(category, metric = 'money') {
        const stats = {};

        this.beans.forEach(bean => {
            const tagValue = bean[category];
            if (tagValue) {
                if (!stats[tagValue]) {
                    stats[tagValue] = 0;
                }
                if (metric === 'money') {
                    stats[tagValue] += bean.price;
                } else {
                    stats[tagValue] += (bean.originalAmount - bean.amount);
                }
            }
        });

        const total = Object.values(stats).reduce((sum, val) => sum + val, 0);

        return Object.entries(stats)
            .sort((a, b) => b[1] - a[1])
            .map(([tag, amount]) => ({
                tag,
                amount,
                percent: total > 0 ? Math.round((amount / total) * 100) : 0
            }));
    }
}

// 标签选择器
class TagSelector {
    constructor(container, category, tagManager, selected = '') {
        this.container = container;
        this.category = category;
        this.tagManager = tagManager;
        this.selected = selected;
        this.render();
    }

    render() {
        const tags = this.tagManager.getTags(this.category);

        this.container.innerHTML = tags.map(option =>
            `<div class="tag-option ${option === this.selected ? 'selected' : ''}" data-value="${option}">${option}</div>`
        ).join('') + '<div class="tag-option add-custom" data-action="add">+ 自定义</div>';

        this.container.querySelectorAll('.tag-option').forEach(tag => {
            if (tag.dataset.action === 'add') {
                tag.addEventListener('click', () => this.addCustomTag());
            } else {
                tag.addEventListener('click', () => this.selectTag(tag));
            }
        });
    }

    selectTag(tagElement) {
        const value = tagElement.dataset.value;

        // 取消之前的选择
        this.container.querySelectorAll('.tag-option').forEach(t => t.classList.remove('selected'));

        // 如果点击的是已选中的标签，则取消选择
        if (this.selected === value) {
            this.selected = '';
        } else {
            tagElement.classList.add('selected');
            this.selected = value;
        }
    }

    addCustomTag() {
        const tagName = prompt(`请输入新的${TAG_LABELS[this.category]}:`);
        if (tagName && tagName.trim()) {
            const added = this.tagManager.addTag(this.category, tagName.trim());
            if (added) {
                this.selected = tagName.trim();
                this.render();
            } else {
                alert('该标签已存在');
            }
        }
    }

    getSelected() {
        return this.selected;
    }

    setSelected(value) {
        this.selected = value;
        this.render();
    }
}

// UI 管理
class UI {
    constructor(inventory, tagManager) {
        this.inventory = inventory;
        this.tagManager = tagManager;
        this.tagSelectors = {};
        this.currentTrendType = 'month';
        this.currentTrendMetric = 'money';
        this.currentTagStatsCategory = 'origin';
        this.currentTagStatsMetric = 'money';
        this.initElements();
        this.bindEvents();
        this.updateHeaderText();
        this.render();
    }

    initElements() {
        this.beanList = document.getElementById('beanList');
        this.searchInput = document.getElementById('searchInput');

        // 页面切换
        this.navTabs = document.querySelectorAll('.nav-tab');
        this.pages = document.querySelectorAll('.page');

        // 添加模态框
        this.addModal = document.getElementById('addModal');
        this.addForm = document.getElementById('addForm');
        this.addBtn = document.getElementById('addBtn');
        this.cancelAddBtn = document.getElementById('cancelAddBtn');

        // 使用模态框
        this.useModal = document.getElementById('useModal');
        this.useForm = document.getElementById('useForm');
        this.cancelUseBtn = document.getElementById('cancelUseBtn');

        // 编辑模态框
        this.editModal = document.getElementById('editModal');
        this.editForm = document.getElementById('editForm');
        this.cancelEditBtn = document.getElementById('cancelEditBtn');

        // 设置默认日期
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('addDate').value = today;
    }

    bindEvents() {
        // 页面切换
        this.navTabs.forEach(tab => {
            tab.addEventListener('click', () => this.switchPage(tab.dataset.page));
        });

        // 搜索
        this.searchInput.addEventListener('input', () => this.render());

        // 添加
        this.addBtn.addEventListener('click', () => this.openAddModal());
        this.cancelAddBtn.addEventListener('click', () => this.closeAddModal());
        this.addForm.addEventListener('submit', (e) => this.handleAdd(e));

        // 使用
        this.cancelUseBtn.addEventListener('click', () => this.closeUseModal());
        this.useForm.addEventListener('submit', (e) => this.handleUse(e));

        // 编辑
        this.cancelEditBtn.addEventListener('click', () => this.closeEditModal());
        this.editForm.addEventListener('submit', (e) => this.handleEdit(e));

        // 单价计算
        ['addAmount', 'addPrice'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.updatePricePerGram('add'));
        });
        ['editAmount', 'editPrice'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.updatePricePerGram('edit'));
        });

        // 点击模态框背景关闭
        [this.addModal, this.useModal, this.editModal].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeAllModals();
                }
            });
        });
    }

    switchPage(pageName) {
        this.navTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.page === pageName);
        });

        this.pages.forEach(page => {
            page.classList.toggle('active', page.id === `${pageName}Page`);
        });

        if (pageName === 'statistics') {
            this.renderStatistics();
        } else if (pageName === 'settings') {
            this.renderSettings();
        }
    }

    updatePricePerGram(prefix) {
        const amount = parseFloat(document.getElementById(`${prefix}Amount`).value) || 0;
        const price = parseFloat(document.getElementById(`${prefix}Price`).value) || 0;
        const pricePerGram = amount > 0 ? (price / amount).toFixed(2) : '0.00';
        document.getElementById(`${prefix}PricePerGram`).textContent = `单价: ¥${pricePerGram}/g`;
    }

    render() {
        const query = this.searchInput.value;
        const beans = this.inventory.searchBeans(query);

        if (beans.length === 0) {
            this.beanList.innerHTML = `
                <div class="empty-state">
                    <p>${query ? '没有找到匹配的咖啡豆' : '还没有添加咖啡豆\n点击下方按钮添加第一个吧'}</p>
                </div>
            `;
            return;
        }

        this.beanList.innerHTML = beans.map(bean => this.createBeanCard(bean)).join('');

        // 绑定按钮事件
        beans.forEach(bean => {
            document.getElementById(`use-${bean.id}`).addEventListener('click', () => this.openUseModal(bean));
            document.getElementById(`edit-${bean.id}`).addEventListener('click', () => this.openEditModal(bean));
            document.getElementById(`delete-${bean.id}`).addEventListener('click', () => this.handleDelete(bean));
        });
    }

    createBeanCard(bean) {
        const isLow = bean.amount < 100;
        const amountClass = isLow ? 'low' : '';
        const warningColor = this.getWarningColor();
        const warningBadge = isLow ? `<span class="warning-badge" style="background: ${warningColor};">快用完</span>` : '';

        const tags = [];
        if (bean.origin) tags.push(bean.origin);
        if (bean.variety) tags.push(bean.variety);
        if (bean.process) tags.push(bean.process);
        if (bean.roast) tags.push(bean.roast);
        if (bean.roaster) tags.push(bean.roaster);

        const tagsHtml = tags.length > 0 ?
            `<div class="bean-info">${tags.map(t => `<span class="info-tag">${this.escapeHtml(t)}</span>`).join('')}</div>` : '';

        const pricePerGram = bean.originalAmount > 0 ? (bean.price / bean.originalAmount).toFixed(2) : '0.00';
        const displayDate = bean.roastDate || bean.purchaseDate || '未知';
        const priceHtml = `<div class="bean-price">¥${bean.price} (¥${pricePerGram}/g) · ${displayDate}</div>`;

        // SVG 图标
        const editIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`;
        const deleteIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;

        const amountColor = this.getAmountColor();

        return `
            <div class="bean-card">
                <div class="bean-actions-top">
                    <button class="icon-btn" id="edit-${bean.id}" title="编辑">${editIcon}</button>
                    <button class="icon-btn" id="delete-${bean.id}" title="删除">${deleteIcon}</button>
                </div>
                <div class="bean-header">
                    <div class="bean-name">${this.escapeHtml(bean.name)}${warningBadge}</div>
                </div>
                <div class="bean-amount ${amountClass}" style="color: ${amountColor};">${bean.amount.toFixed(1)}g</div>
                ${tagsHtml}
                ${priceHtml}
                ${bean.note ? `<div style="color: #666; font-size: 14px; margin-bottom: 15px;">${this.escapeHtml(bean.note)}</div>` : ''}
                <div class="bean-actions">
                    <button class="btn btn-primary" id="use-${bean.id}">使用</button>
                </div>
            </div>
        `;
    }

    getAmountColor() {
        return localStorage.getItem('amountColor') || '#000';
    }

    setAmountColor(color) {
        localStorage.setItem('amountColor', color);
    }

    getWarningColor() {
        return localStorage.getItem('warningColor') || '#000';
    }

    setWarningColor(color) {
        localStorage.setItem('warningColor', color);
    }

    renderStatistics() {
        const monthSpending = this.inventory.getMonthlySpending();
        const yearSpending = this.inventory.getYearlySpending();
        const totalValue = this.inventory.getTotalInventoryValue();
        const monthConsumption = this.inventory.getMonthlyConsumption();
        const yearConsumption = this.inventory.getYearlyConsumption();
        const totalConsumption = this.inventory.getTotalConsumption();

        document.getElementById('monthSpending').textContent = `¥${monthSpending.toFixed(0)}`;
        document.getElementById('yearSpending').textContent = `¥${yearSpending.toFixed(0)}`;
        document.getElementById('totalValue').textContent = `¥${totalValue.toFixed(0)}`;
        document.getElementById('monthConsumption').textContent = `${monthConsumption.toFixed(0)}g`;
        document.getElementById('yearConsumption').textContent = `${yearConsumption.toFixed(0)}g`;
        document.getElementById('totalConsumption').textContent = `${totalConsumption.toFixed(0)}g`;

        this.renderTrends();
        this.renderTagStats();
    }

    renderTrends() {
        const trendTabs = document.querySelectorAll('.trend-tab[data-trend]');
        trendTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.trend === this.currentTrendType);
            tab.onclick = () => {
                this.currentTrendType = tab.dataset.trend;
                this.renderTrends();
            };
        });

        const metricTabs = document.querySelectorAll('.trend-tab[data-metric]');
        metricTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.metric === this.currentTrendMetric);
            tab.onclick = () => {
                this.currentTrendMetric = tab.dataset.metric;
                this.renderTrends();
            };
        });

        const trends = this.currentTrendType === 'month'
            ? this.inventory.getMonthlyTrends(this.currentTrendMetric)
            : this.inventory.getYearlyTrends(this.currentTrendMetric);

        const maxAmount = Math.max(...trends.map(t => t.amount), 1);

        const trendChart = document.getElementById('trendChart');
        if (trends.length === 0) {
            trendChart.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">暂无数据</div>';
        } else {
            const unit = this.currentTrendMetric === 'money' ? '¥' : '';
            const suffix = this.currentTrendMetric === 'money' ? '' : 'g';
            trendChart.innerHTML = trends.map(trend => `
                <div class="trend-item">
                    <div class="trend-label">${trend.label}</div>
                    <div class="trend-bar">
                        <div class="trend-bar-fill" style="width: ${(trend.amount / maxAmount) * 100}%"></div>
                    </div>
                    <div class="trend-value">${unit}${trend.amount.toFixed(0)}${suffix}</div>
                </div>
            `).join('');
        }
    }

    renderTagStats() {
        const categories = this.tagManager.getAllCategories();
        const tabsContainer = document.getElementById('tagStatsTabs');

        tabsContainer.innerHTML = categories.map(cat =>
            `<button class="tag-stats-tab ${cat === this.currentTagStatsCategory ? 'active' : ''}" data-category="${cat}">${TAG_LABELS[cat]}</button>`
        ).join('');

        tabsContainer.querySelectorAll('.tag-stats-tab').forEach(tab => {
            tab.onclick = () => {
                this.currentTagStatsCategory = tab.dataset.category;
                this.renderTagStats();
            };
        });

        const metricTabs = document.querySelectorAll('.trend-tab[data-tag-metric]');
        metricTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tagMetric === this.currentTagStatsMetric);
            tab.onclick = () => {
                this.currentTagStatsMetric = tab.dataset.tagMetric;
                this.renderTagStats();
            };
        });

        const stats = this.inventory.getTagStats(this.currentTagStatsCategory, this.currentTagStatsMetric);
        const contentContainer = document.getElementById('tagStatsContent');

        if (stats.length === 0) {
            contentContainer.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">暂无数据</div>';
        } else {
            const unit = this.currentTagStatsMetric === 'money' ? '¥' : '';
            const suffix = this.currentTagStatsMetric === 'money' ? '' : 'g';
            contentContainer.innerHTML = stats.map(stat => `
                <div class="tag-stat-item">
                    <div class="tag-stat-name">${this.escapeHtml(stat.tag)}</div>
                    <div class="tag-stat-value">${unit}${stat.amount.toFixed(0)}${suffix}</div>
                    <div class="tag-stat-percent">${stat.percent}%</div>
                </div>
            `).join('');
        }
    }

    renderSettings() {
        // 应用标题和副标题
        const appTitleInput = document.getElementById('appTitleInput');
        const appSubtitleInput = document.getElementById('appSubtitleInput');

        appTitleInput.value = this.getAppTitle();
        appSubtitleInput.value = this.getAppSubtitle();

        appTitleInput.addEventListener('input', (e) => {
            this.setAppTitle(e.target.value);
            this.updateHeaderText();
        });

        appSubtitleInput.addEventListener('input', (e) => {
            this.setAppSubtitle(e.target.value);
            this.updateHeaderText();
        });

        // 克数颜色选择器
        const amountColorInput = document.getElementById('amountColor');
        const resetColorBtn = document.getElementById('resetColorBtn');

        amountColorInput.value = this.getAmountColor();

        amountColorInput.addEventListener('input', (e) => {
            this.setAmountColor(e.target.value);
            this.render();
        });

        resetColorBtn.addEventListener('click', () => {
            this.setAmountColor('#000');
            amountColorInput.value = '#000';
            this.render();
        });

        // 快用完提示颜色选择器
        const warningColorInput = document.getElementById('warningColor');
        const resetWarningColorBtn = document.getElementById('resetWarningColorBtn');

        warningColorInput.value = this.getWarningColor();

        warningColorInput.addEventListener('input', (e) => {
            this.setWarningColor(e.target.value);
            this.render();
        });

        resetWarningColorBtn.addEventListener('click', () => {
            this.setWarningColor('#000');
            warningColorInput.value = '#000';
            this.render();
        });

        // 标签管理
        const tagManagement = document.getElementById('tagManagement');
        const categories = this.tagManager.getAllCategories();

        tagManagement.innerHTML = categories.map(category => {
            const tags = this.tagManager.getTags(category);
            return `
                <div class="tag-category">
                    <div class="tag-category-title">${TAG_LABELS[category]}</div>
                    <div class="tag-list">
                        ${tags.map(tag => `
                            <div class="tag-item">
                                <span>${this.escapeHtml(tag)}</span>
                                <span class="tag-item-delete" data-category="${category}" data-tag="${tag}">×</span>
                            </div>
                        `).join('')}
                        <div class="tag-item-add" data-category="${category}">+ 添加</div>
                    </div>
                </div>
            `;
        }).join('');

        // 绑定删除事件
        tagManagement.querySelectorAll('.tag-item-delete').forEach(btn => {
            btn.onclick = () => {
                if (confirm(`确定要删除"${btn.dataset.tag}"标签吗？`)) {
                    this.tagManager.removeTag(btn.dataset.category, btn.dataset.tag);
                    this.renderSettings();
                }
            };
        });

        // 绑定添加事件
        tagManagement.querySelectorAll('.tag-item-add').forEach(btn => {
            btn.onclick = () => {
                const category = btn.dataset.category;
                const tagName = prompt(`请输入新的${TAG_LABELS[category]}:`);
                if (tagName && tagName.trim()) {
                    const added = this.tagManager.addTag(category, tagName.trim());
                    if (added) {
                        this.renderSettings();
                    } else {
                        alert('该标签已存在');
                    }
                }
            };
        });
    }

    getAppTitle() {
        return localStorage.getItem('appTitle') || '咖啡豆库存';
    }

    setAppTitle(title) {
        localStorage.setItem('appTitle', title);
    }

    getAppSubtitle() {
        return localStorage.getItem('appSubtitle') || '记录你的每一杯咖啡';
    }

    setAppSubtitle(subtitle) {
        localStorage.setItem('appSubtitle', subtitle);
    }

    updateHeaderText() {
        document.getElementById('appTitle').textContent = this.getAppTitle();
        document.getElementById('appSubtitle').textContent = this.getAppSubtitle();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 添加模态框
    openAddModal() {
        this.addForm.reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('addDate').value = today;

        // 初始化标签选择器
        this.tagSelectors.addOrigin = new TagSelector(document.getElementById('addOriginTags'), 'origin', this.tagManager);
        this.tagSelectors.addVariety = new TagSelector(document.getElementById('addVarietyTags'), 'variety', this.tagManager);
        this.tagSelectors.addProcess = new TagSelector(document.getElementById('addProcessTags'), 'process', this.tagManager);
        this.tagSelectors.addRoast = new TagSelector(document.getElementById('addRoastTags'), 'roast', this.tagManager);
        this.tagSelectors.addRoaster = new TagSelector(document.getElementById('addRoasterTags'), 'roaster', this.tagManager);

        this.updatePricePerGram('add');
        this.addModal.classList.add('active');
        document.getElementById('addName').focus();
    }

    closeAddModal() {
        this.addModal.classList.remove('active');
    }

    handleAdd(e) {
        e.preventDefault();
        const data = {
            name: document.getElementById('addName').value.trim(),
            amount: document.getElementById('addAmount').value,
            price: document.getElementById('addPrice').value,
            purchaseDate: document.getElementById('addDate').value,
            roastDate: document.getElementById('addRoastDate').value,
            origin: this.tagSelectors.addOrigin.getSelected(),
            variety: this.tagSelectors.addVariety.getSelected(),
            process: this.tagSelectors.addProcess.getSelected(),
            roast: this.tagSelectors.addRoast.getSelected(),
            roaster: this.tagSelectors.addRoaster.getSelected(),
            note: document.getElementById('addNote').value.trim()
        };

        if (data.name && data.amount && data.price) {
            this.inventory.addBean(data);
            this.closeAddModal();
            this.render();
        }
    }

    // 使用模态框
    openUseModal(bean) {
        this.inventory.currentUseId = bean.id;
        this.useForm.reset();
        document.querySelector('#useModal .modal-header').textContent = `使用：${bean.name}`;
        this.useModal.classList.add('active');
        document.getElementById('useAmount').focus();
    }

    closeUseModal() {
        this.useModal.classList.remove('active');
        this.inventory.currentUseId = null;
    }

    handleUse(e) {
        e.preventDefault();
        const amount = document.getElementById('useAmount').value;

        if (amount && this.inventory.currentUseId) {
            this.inventory.useBean(this.inventory.currentUseId, amount);
            this.closeUseModal();
            this.render();
        }
    }

    // 编辑模态框
    openEditModal(bean) {
        this.inventory.currentEditId = bean.id;
        document.getElementById('editName').value = bean.name;
        document.getElementById('editAmount').value = bean.amount;
        document.getElementById('editPrice').value = bean.price;
        document.getElementById('editDate').value = bean.purchaseDate || '';
        document.getElementById('editRoastDate').value = bean.roastDate || '';
        document.getElementById('editNote').value = bean.note || '';

        // 初始化标签选择器
        this.tagSelectors.editOrigin = new TagSelector(document.getElementById('editOriginTags'), 'origin', this.tagManager, bean.origin);
        this.tagSelectors.editVariety = new TagSelector(document.getElementById('editVarietyTags'), 'variety', this.tagManager, bean.variety);
        this.tagSelectors.editProcess = new TagSelector(document.getElementById('editProcessTags'), 'process', this.tagManager, bean.process);
        this.tagSelectors.editRoast = new TagSelector(document.getElementById('editRoastTags'), 'roast', this.tagManager, bean.roast);
        this.tagSelectors.editRoaster = new TagSelector(document.getElementById('editRoasterTags'), 'roaster', this.tagManager, bean.roaster);

        this.updatePricePerGram('edit');
        this.editModal.classList.add('active');
        document.getElementById('editName').focus();
    }

    closeEditModal() {
        this.editModal.classList.remove('active');
        this.inventory.currentEditId = null;
    }

    handleEdit(e) {
        e.preventDefault();
        const data = {
            name: document.getElementById('editName').value.trim(),
            amount: document.getElementById('editAmount').value,
            price: document.getElementById('editPrice').value,
            purchaseDate: document.getElementById('editDate').value,
            roastDate: document.getElementById('editRoastDate').value,
            origin: this.tagSelectors.editOrigin.getSelected(),
            variety: this.tagSelectors.editVariety.getSelected(),
            process: this.tagSelectors.editProcess.getSelected(),
            roast: this.tagSelectors.editRoast.getSelected(),
            roaster: this.tagSelectors.editRoaster.getSelected(),
            note: document.getElementById('editNote').value.trim()
        };

        if (data.name && data.amount && data.price && this.inventory.currentEditId) {
            this.inventory.updateBean(this.inventory.currentEditId, data);
            this.closeEditModal();
            this.render();
        }
    }

    // 删除
    handleDelete(bean) {
        if (confirm(`确定要删除 "${bean.name}" 吗？`)) {
            this.inventory.deleteBean(bean.id);
            this.render();
        }
    }

    closeAllModals() {
        this.closeAddModal();
        this.closeUseModal();
        this.closeEditModal();
    }
}

// 初始化应用
const tagManager = new TagManager();
const inventory = new CoffeeInventory();
const ui = new UI(inventory, tagManager);
