function toggleAllCheckboxes() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.todo-checkbox');

    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

function deleteSelected() {
    const checkedBoxes = document.querySelectorAll('.todo-checkbox:checked');

    if (checkedBoxes.length === 0) {
        alert('削除する項目を選択してください。');
        return;
    }

    // より詳細な確認メッセージ
    const selectedTasks = Array.from(checkedBoxes).map(cb => {
    const todoItem = cb.closest('.todo-item');
    const content = todoItem.querySelector('.todo-content').textContent;
    return content.length > 20 ? content.substring(0, 20) + '...' : content;
    });

    let confirmMessage = `以下の${checkedBoxes.length}個のタスクを削除しますか？\n\n`;
    selectedTasks.forEach((task, index) => {
        confirmMessage += `${index + 1}. ${task}\n`;
    });

    if (confirm(confirmMessage)) {
        document.getElementById('bulkDeleteForm').submit();
    }
}

// 個別削除の確認処理を改善
function confirmIndividualDelete(event, taskContent) {
    const shortContent = taskContent.length > 30 ? taskContent.substring(0, 30) + '...' : taskContent;
    const message = `以下のタスクを削除しますか？\n\n${shortContent}`;

    if (!confirm(message)) {
        event.preventDefault();
        return false;
    }
    return true;
}

// チェックボックスの状態に応じて全選択チェックボックスを更新
document.addEventListener('change', function(e) {
    if (e.target.classList.contains('todo-checkbox')) {
        const allCheckboxes = document.querySelectorAll('.todo-checkbox');
        const checkedCheckboxes = document.querySelectorAll('.todo-checkbox:checked');
        const selectAll = document.getElementById('selectAll');

        if (checkedCheckboxes.length === 0) {
            selectAll.indeterminate = false;
            selectAll.checked = false;
        } else if (checkedCheckboxes.length === allCheckboxes.length) {
            selectAll.indeterminate = false;
            selectAll.checked = true;
        } else {
            selectAll.indeterminate = true;
        }
    }
});

// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', function() {
    // 一括削除ボタンの表示/非表示を制御
    const toggleBulkDeleteButton = () => {
        const checkedBoxes = document.querySelectorAll('.todo-checkbox:checked');
        const bulkDeleteBtn = document.querySelector('.bulk-delete-btn');

        if (bulkDeleteBtn) {
            if (checkedBoxes.length > 0) {
                bulkDeleteBtn.style.opacity = '1';
                bulkDeleteBtn.disabled = false;
                bulkDeleteBtn.textContent = `選択した${checkedBoxes.length}個を削除`;
            } else {
                bulkDeleteBtn.style.opacity = '0.5';
                bulkDeleteBtn.disabled = true;
                bulkDeleteBtn.textContent = '選択した項目を削除';
            }
        }
    };

    // チェックボックスの変更を監視
    document.addEventListener('change', function(e) {
        if (e.target.classList.contains('todo-checkbox') || e.target.id === 'selectAll') {
            toggleBulkDeleteButton();
        }
    });

    // 初期状態の設定
    toggleBulkDeleteButton();
});