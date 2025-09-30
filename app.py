from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_cors import CORS
from flask_wtf.csrf import CSRFProtect
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from datetime import datetime
import os

app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///site.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SECRET_KEY"] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
csrf = CSRFProtect(app)

# CORSの初期化
CORS(app)

# SQLAlchemyの設定
db = SQLAlchemy(app)
migrate = Migrate(app, db)


# --------------------------
# データベースモデル
# --------------------------
class Todo(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.String(200), nullable=False)
    date_created = db.Column(db.DateTime, default=datetime.now(), nullable=False)
    is_completed = db.Column(db.Boolean, nullable=False, default=False)
    date_completed = db.Column(db.DateTime, nullable=True)

    def __repr__(self):
        return f"{self.content}"  # ✅ 修正


# --------------------------
# データベースの初期化
# --------------------------
with app.app_context():
    db.create_all()
    print("テーブルを作成しました。")


# --------------------------
# ルーティング
# --------------------------
# create
@app.route("/", methods=["GET", "POST"])
def index():
    if request.method == "POST":
        task_content = request.form['content']
        new_task = Todo(content=task_content)

        try:
            db.session.add(new_task)
            db.session.commit()
            flash('タスクを追加しました。', 'success')  # ✅ フラッシュメッセージ追加
            return redirect(url_for("index"))
        except Exception as e:
            db.session.rollback()  # ✅ ロールバック追加
            flash('タスクの追加でエラーが発生しました。', 'error')
            print(f"追加エラー: {e}")
            return redirect(url_for("index"))
    else:
        todos = Todo.query.filter_by(is_completed=False).order_by(Todo.date_created).all()
        completed_todos = Todo.query.filter_by(is_completed=True).order_by(Todo.date_completed.desc()).all()
        return render_template("index.html", todos=todos, completed_todos=completed_todos)


@app.route('/delete/<int:id>', methods=['POST'])
def delete(id):
    """個別のTODOアイテムを削除"""
    try:
        todo = Todo.query.get_or_404(id)
        print(f"削除対象: ID={id}, Content={todo.content}")  # ✅ デバッグログ

        db.session.delete(todo)
        db.session.commit()

        return jsonify({"message": f"タスク '{todo.content}' を削除しました。"}), 200

    except Exception as e:
        db.session.rollback()  # ✅ ロールバック追加
        print(f"削除エラー: {e}")
        return jsonify({"error": "サーバー内部で削除処理エラーが発生しました。"}), 500


@app.route('/delete-selected', methods=['POST'])
def delete_selected():
    """選択されたTODOアイテムを一括削除"""
    selected_todos = request.form.getlist('selected_todos')

    if not selected_todos:
        #ステータスコード400 (Bad Request) とJSONメッセージを返す
        return jsonify({"error": "削除する項目が選択されていません。"}), 400

    try:
        # IDを整数に変換し、無効なIDをチェック
        todo_ids = []
        for todo_id_str in selected_todos:
            try:
                todo_ids.append(int(todo_id_str))
            except ValueError:
                return jsonify({"error": f"無効なIDが検出されました: {todo_id_str}"}), 400
        # 削除実行
        deleted_count = Todo.query.filter(Todo.id.in_(todo_ids)).delete(synchronize_session=False)
        db.session.commit()

        return jsonify({"message": f"{deleted_count}個のタスクが削除されました"}), 200

    except Exception as e:
        db.session.rollback()  # ✅ ロールバック追加
        print(f"一括削除エラー: {e}")
        #ステータスコード500 (Internal Server Error) とエラーメッセージをJSONで返す
        return jsonify({"error": "サーバー内部で削除エラーが発生しました。"}), 500

#状態の更新
@app.route('/success/<int:id>', methods=['POST'])
def success(id):
    """個別のTODOアイテムを更新する"""
    try:
        todo = Todo.query.get_or_404(id)
        #完了状態への更新
        todo.is_completed = True
        #完了日時の記録
        todo.date_completed = datetime.now()
        print(f"完了対象:ID={id}, Content={todo.content}")

        db.session.commit()
        flash(f"タスク「{todo.content}」を完了しました", "success")
        return redirect(url_for('complete'))  # 完了一覧ページへ

    except Exception as e:
        db.session.rollback()
        flash("完了処理に失敗しました", "error")
        print(f"完了処理エラー: {e}")
        return redirect(url_for('index'))

@app.route('/success-selected', methods=['POST'])
def success_selected():
    """選択されたTodoアイテムを一括登録"""
    selected_todos = request.form.getlist('selected_todos')

    if not selected_todos:
        return jsonify({"error": "登録する項目が選択されていません"}), 400

    try:
        todo_ids = []
        for todo_id_str in selected_todos:
            try:
                todo_ids.append(int(todo_id_str))
            except ValueError:
                return jsonify({"error": f"無効なIDが検出されました: {todo_id_str}"}), 400
        #登録実行(更新)
        success_count = db.session.query(Todo).filter(Todo.id.in_(todo_ids)).update(
            {
                # is_completedをTrueに設定
                Todo.is_completed: True,
                # date_completedに現在時刻を記録
                Todo.date_completed: datetime.utcnow()
            },
            synchronize_session=False
        )
        db.session.commit()

        return jsonify({"message": f"{success_count}個のタスクが完了しました"}), 200

    except Exception as e:
        db.session.rollback()
        print(f"一括登録エラー: {e}")
        return jsonify({"error": "サーバー内部で完了処理エラーが発生しました。"}), 500

# 完了したタスク一覧ページ
@app.route('/complete', methods=['GET', 'POST'])
def complete_list():
    completed_todos = Todo.query.filter_by(is_completed=True).all()
    return render_template('complete.html', tasks=completed_todos)



@app.route("/edit/<int:id>", methods=["GET", "POST"])
def edit(id):
    """TODOアイテムを編集"""
    task = Todo.query.get_or_404(id)

    if request.method == "POST":
        task.content = request.form["content"]

        try:
            db.session.commit()
            flash(f"タスク「{task.content}」を更新しました", "success")
            return redirect(url_for('index'))
        except Exception as e:
            db.session.rollback()  # ✅ ロールバック追加
            flash("更新に失敗しました", "error")
            print(f"更新エラー: {e}")
            return redirect(url_for('edit', id=id))
    else:
        return render_template("edit.html", task=task)


if __name__ == "__main__":
    app.run(debug=True)
